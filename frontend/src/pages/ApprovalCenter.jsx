import React, { useState, useEffect } from 'react';
import { procurementAPI, aiAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { 
  CheckCircle2, XCircle, ShieldCheck, Clock, FileText, ArrowRight, 
  UserCheck, AlertTriangle, Bot, ShieldAlert, ExternalLink, Sparkles,
  Search, Download, CheckSquare, Square, RefreshCw, Filter, Layers
} from 'lucide-react';

export const ApprovalCenter = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('REQUISITIONS');
  const [requests, setRequests] = useState([]);
  const [rules, setRules] = useState([]);
  const [logs, setLogs] = useState([]);
  const [proposals, setProposals] = useState([]);
  
  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'
  const [proposalFilter, setProposalFilter] = useState('ALL');
  
  // Multi-Select Bulk Actions State
  const [selectedPrIds, setSelectedPrIds] = useState(new Set());
  const [bulkActionLoading, setBulkActionLoading] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [actionInProgress, setActionInProgress] = useState(null);

  useEffect(() => {
    fetchApprovalData();
  }, []);

  const fetchApprovalData = async () => {
    try {
      setLoading(true);
      const [prsRes, rulesRes, logsRes, proposalsRes] = await Promise.all([
        procurementAPI.getPurchaseRequests().catch(() => ({ data: [] })),
        procurementAPI.getApprovalRules().catch(() => ({ data: [] })),
        procurementAPI.getApprovalLogs().catch(() => ({ data: [] })),
        aiAPI.getProposals().catch(() => ({ data: [] }))
      ]);
      setRequests(Array.isArray(prsRes.data) ? prsRes.data : []);
      setRules(Array.isArray(rulesRes.data) ? rulesRes.data : []);
      setLogs(Array.isArray(logsRes.data) ? logsRes.data : []);
      
      const propData = Array.isArray(proposalsRes.data) 
        ? proposalsRes.data 
        : (proposalsRes.data?.results || []);
      setProposals(Array.isArray(propData) ? propData : []);
    } catch (err) {
      toast.error('Failed to load approval center data', 'Data Error');
    } finally {
      setLoading(false);
    }
  };

  // Single Approval
  const handleApprove = async (id, requestNumber) => {
    try {
      await procurementAPI.approvePurchaseRequest(id, { comments: 'Approved via Enterprise Approval Engine' });
      toast.success(`${requestNumber || 'Requisition'} approved successfully`, 'Approval Granted');
      setSelectedPrIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      fetchApprovalData();
    } catch (err) {
      toast.error(err?.response?.data?.detail || err?.message || 'Approval failed', 'Error');
    }
  };

  // Single Rejection
  const handleReject = async (id, requestNumber) => {
    try {
      await procurementAPI.rejectPurchaseRequest(id, { comments: 'Rejected due to budget constraints' });
      toast.info(`${requestNumber || 'Requisition'} was rejected`, 'Requisition Rejected');
      setSelectedPrIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      fetchApprovalData();
    } catch (err) {
      toast.error(err?.response?.data?.detail || err?.message || 'Rejection failed', 'Error');
    }
  };

  // Multi-Select Handlers
  const toggleSelectPr = (id) => {
    setSelectedPrIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAllPending = () => {
    const pendingIds = filteredRequests
      .filter((pr) => pr.status === 'PENDING' || pr.status === 'PENDING_APPROVAL' || !pr.status)
      .map((pr) => pr.id);

    if (selectedPrIds.size === pendingIds.length && pendingIds.length > 0) {
      setSelectedPrIds(new Set());
    } else {
      setSelectedPrIds(new Set(pendingIds));
    }
  };

  // Bulk Approve
  const handleBulkApprove = async () => {
    if (selectedPrIds.size === 0) return;
    setBulkActionLoading(true);
    let successCount = 0;

    for (const id of selectedPrIds) {
      try {
        await procurementAPI.approvePurchaseRequest(id, { comments: 'Bulk approved via Manager Control Console' });
        successCount++;
      } catch (err) {
        console.error(`Error approving PR ${id}:`, err);
      }
    }

    toast.success(`Successfully approved ${successCount} requisitions in batch`, 'Bulk Action Complete');
    setSelectedPrIds(new Set());
    setBulkActionLoading(false);
    fetchApprovalData();
  };

  // Bulk Reject
  const handleBulkReject = async () => {
    if (selectedPrIds.size === 0) return;
    setBulkActionLoading(true);
    let count = 0;

    for (const id of selectedPrIds) {
      try {
        await procurementAPI.rejectPurchaseRequest(id, { comments: 'Bulk rejected during quarterly review' });
        count++;
      } catch (err) {
        console.error(`Error rejecting PR ${id}:`, err);
      }
    }

    toast.warning(`Rejected ${count} requisitions in batch`, 'Bulk Action Complete');
    setSelectedPrIds(new Set());
    setBulkActionLoading(false);
    fetchApprovalData();
  };

  // AI Proposals Handler
  const handleProposalAction = async (proposalId, actionType) => {
    setActionInProgress(proposalId);
    try {
      await aiAPI.confirmProposal(proposalId, {
        action: actionType,
        comments: actionType === 'CONFIRM' ? 'Authorized via Approval Center' : 'Rejected via Approval Center'
      });
      toast.success(`AI Action proposal ${actionType === 'CONFIRM' ? 'confirmed' : 'rejected'}`, 'Governance Enforced');
      await fetchApprovalData();
    } catch (err) {
      toast.error(err?.data?.error || err?.message || 'Failed to update proposal state', 'Proposal Error');
    } finally {
      setActionInProgress(null);
    }
  };

  // Export CSV Report
  const handleExportCSV = () => {
    const headers = ['Request Number', 'Title', 'Department', 'Budget', 'Status', 'Required By', 'Requested By'];
    const rows = filteredRequests.map((pr) => [
      pr.request_number,
      `"${(pr.title || '').replace(/"/g, '""')}"`,
      pr.department_name || 'General',
      pr.total_budget || 0,
      pr.status || 'PENDING',
      pr.required_by_date || '',
      pr.created_by_email || ''
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Approval_Requisitions_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.info('Approval requisitions downloaded as CSV', 'Export Generated');
  };

  // Filtered Requisitions
  const filteredRequests = (requests || []).filter((pr) => {
    const matchesSearch = 
      (pr.request_number || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (pr.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (pr.department_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (pr.created_by_email || '').toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'PENDING') return pr.status === 'PENDING' || pr.status === 'PENDING_APPROVAL' || !pr.status;
    return pr.status === statusFilter;
  });

  const pendingCount = (requests || []).filter(pr => pr.status === 'PENDING' || pr.status === 'PENDING_APPROVAL' || !pr.status).length;
  const approvedCount = (requests || []).filter(pr => pr.status === 'APPROVED').length;
  const rejectedCount = (requests || []).filter(pr => pr.status === 'REJECTED').length;
  const pendingProposalsCount = (proposals || []).filter(p => p.status === 'PENDING').length;

  const filteredProposals = (proposals || []).filter(p => {
    if (proposalFilter === 'ALL') return true;
    return p.status === proposalFilter;
  });

  return (
    <div className="page-body">
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <span className="badge badge-indigo">Enterprise Governance</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>Multi-Tier Rule Engine & PAAL Safety Guard</span>
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)' }}>Procurement Approval Center</h1>
        </div>

        {/* Tab Switcher & Export */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button 
            className="btn btn-secondary" 
            onClick={handleExportCSV}
            style={{ fontSize: '0.82rem', padding: '0.5rem 0.9rem' }}
            title="Download CSV report"
          >
            <Download size={15} />
            <span>Export CSV</span>
          </button>

          <div style={{ display: 'flex', background: 'rgba(15, 23, 42, 0.6)', padding: '0.3rem', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
            <button 
              onClick={() => setActiveTab('REQUISITIONS')}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'REQUISITIONS' ? 'var(--primary)' : 'transparent',
                color: activeTab === 'REQUISITIONS' ? '#FFF' : 'var(--text-muted)',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              <FileText size={15} />
              <span>Requisitions</span>
              {pendingCount > 0 && (
                <span style={{ background: '#F59E0B', color: '#000', fontSize: '0.68rem', padding: '0.1rem 0.45rem', borderRadius: '10px', fontWeight: 800 }}>
                  {pendingCount}
                </span>
              )}
            </button>
            <button 
              onClick={() => setActiveTab('AI_PROPOSALS')}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'AI_PROPOSALS' ? '#6366F1' : 'transparent',
                color: activeTab === 'AI_PROPOSALS' ? '#FFF' : 'var(--text-muted)',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              <Bot size={15} />
              <span>AI Action Proposals</span>
              {pendingProposalsCount > 0 && (
                <span style={{ background: '#EF4444', color: '#FFF', fontSize: '0.68rem', padding: '0.1rem 0.45rem', borderRadius: '10px', fontWeight: 800 }}>
                  {pendingProposalsCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'REQUISITIONS' ? (
        <>
          {/* Configurable Threshold Rules Banner */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
            {(rules || []).map((r) => (
              <div key={r.id} className="glass-panel" style={{ padding: '1.25rem', borderLeft: '4px solid #6366F1' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#818CF8', textTransform: 'uppercase' }}>Configured Rule Threshold</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#FFF', margin: '0.2rem 0' }}>{r.name}</div>
                <div style={{ fontSize: '0.9rem', color: '#10B981', fontWeight: 700 }}>
                  ₹{parseFloat(r.min_amount || 0).toLocaleString()} — ₹{parseFloat(r.max_amount || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <UserCheck size={14} /> Required Role: <strong style={{ color: '#FFF' }}>{r.required_role}</strong>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Search & Status Filter Toolbar */}
          <div className="glass-panel" style={{ padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            {/* Search Input */}
            <div style={{ position: 'relative', width: '320px' }}>
              <Search size={16} color="var(--text-dim)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search PRs by title, ID, requester..."
                className="form-input"
                style={{ width: '100%', paddingLeft: '38px', height: '38px', fontSize: '0.85rem' }}
              />
            </div>

            {/* Status Filter Tabs */}
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <Filter size={14} /> Status:
              </span>
              {[
                { label: 'All', value: 'ALL', count: requests.length },
                { label: 'Pending', value: 'PENDING', count: pendingCount },
                { label: 'Approved', value: 'APPROVED', count: approvedCount },
                { label: 'Rejected', value: 'REJECTED', count: rejectedCount }
              ].map((pill) => (
                <button
                  key={pill.value}
                  onClick={() => setStatusFilter(pill.value)}
                  style={{
                    background: statusFilter === pill.value ? 'rgba(99, 102, 241, 0.25)' : 'rgba(30, 41, 59, 0.5)',
                    border: `1px solid ${statusFilter === pill.value ? '#6366F1' : '#1E293B'}`,
                    color: statusFilter === pill.value ? '#FFF' : 'var(--text-muted)',
                    padding: '0.35rem 0.75rem',
                    borderRadius: '8px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s'
                  }}
                >
                  {pill.label} ({pill.count})
                </button>
              ))}
            </div>

            {/* Select All Pending Button */}
            {pendingCount > 0 && (
              <button
                onClick={handleSelectAllPending}
                className="btn btn-secondary"
                style={{ fontSize: '0.78rem', padding: '0.4rem 0.8rem' }}
              >
                {selectedPrIds.size === pendingCount ? <CheckSquare size={15} color="#6366F1" /> : <Square size={15} />}
                <span>{selectedPrIds.size === pendingCount ? 'Deselect All' : `Select All Pending (${pendingCount})`}</span>
              </button>
            )}
          </div>

          {/* Pending Approval Requests List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '3rem' }}>
            {filteredRequests.length > 0 ? (
              filteredRequests.map((pr) => {
                const isPending = pr.status === 'PENDING' || pr.status === 'PENDING_APPROVAL' || !pr.status;
                const isSelected = selectedPrIds.has(pr.id);

                return (
                  <div 
                    key={pr.id} 
                    className="glass-panel" 
                    style={{ 
                      padding: '1.5rem', 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center',
                      border: isSelected ? '1px solid rgba(99, 102, 241, 0.7)' : '1px solid var(--border-color)',
                      background: isSelected ? 'rgba(99, 102, 241, 0.08)' : 'var(--bg-card)',
                      transition: 'all 0.2s'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.25rem' }}>
                      {/* Checkbox for Bulk Actions (Only on pending) */}
                      {isPending && (
                        <div 
                          onClick={() => toggleSelectPr(pr.id)}
                          style={{ cursor: 'pointer', marginTop: '4px', color: isSelected ? '#818CF8' : 'var(--text-dim)' }}
                        >
                          {isSelected ? <CheckSquare size={20} /> : <Square size={20} />}
                        </div>
                      )}

                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.3rem' }}>
                          <strong style={{ fontSize: '1.1rem', color: '#FFF' }}>{pr.request_number}</strong>
                          <span className={`badge ${pr.priority === 'HIGH' || pr.priority === 'URGENT' ? 'badge-rose' : 'badge-amber'}`}>
                            {pr.priority || 'MEDIUM'} PRIORITY
                          </span>
                          <span className="badge badge-indigo">{pr.department_name || 'IT & Engineering'}</span>
                        </div>
                        
                        <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.4rem' }}>
                          {pr.title}
                        </div>

                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                          <span>Requested Budget: <strong style={{ color: '#10B981' }}>₹{parseFloat(pr.total_budget || 0).toLocaleString()}</strong></span>
                          <span>Required By: <strong>{pr.required_by_date || 'ASAP'}</strong></span>
                          <span>Requested By: <strong>{pr.created_by_email || 'staff@company.com'}</strong></span>
                        </div>

                        {pr.line_items && pr.line_items.length > 0 && (
                          <div style={{ marginTop: '0.75rem', padding: '0.5rem 0.75rem', background: '#0F172A', borderRadius: '6px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            Line Item: <strong style={{ color: '#FFF' }}>{pr.line_items[0].item_name}</strong> (x{pr.line_items[0].quantity} {pr.line_items[0].unit_of_measure}) @ ₹{parseFloat(pr.line_items[0].target_unit_price || 0).toLocaleString()}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Single Action Buttons */}
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                      {pr.status === 'APPROVED' ? (
                        <span className="badge badge-emerald" style={{ padding: '0.5rem 1rem' }}><CheckCircle2 size={16} /> APPROVED</span>
                      ) : pr.status === 'REJECTED' ? (
                        <span className="badge badge-rose" style={{ padding: '0.5rem 1rem' }}><XCircle size={16} /> REJECTED</span>
                      ) : (
                        <>
                          <button className="btn btn-emerald" onClick={() => handleApprove(pr.id, pr.request_number)}>
                            <CheckCircle2 size={16} /> Approve PR
                          </button>
                          <button className="btn btn-secondary" style={{ color: '#EF4444' }} onClick={() => handleReject(pr.id, pr.request_number)}>
                            <XCircle size={16} /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <FileText size={32} color="#6366F1" style={{ margin: '0 auto 0.75rem', opacity: 0.6 }} />
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#FFF' }}>No requisitions match your criteria</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
                  Try changing the search query or status filter.
                </div>
              </div>
            )}
          </div>

          {/* Audit Log Trail */}
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#FFF', marginBottom: '1rem' }}>Approval Audit Logs</h2>
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Requisition</th>
                  <th>Approver</th>
                  <th>Action</th>
                  <th>Comments</th>
                </tr>
              </thead>
              <tbody>
                {(logs || []).map((l) => (
                  <tr key={l.id}>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>{new Date(l.timestamp).toLocaleString()}</td>
                    <td><strong>{l.purchase_request}</strong></td>
                    <td>{l.approver_name}</td>
                    <td>
                      <span className={`badge ${l.action === 'APPROVED' ? 'badge-emerald' : 'badge-rose'}`}>
                        {l.action}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{l.comments}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        /* AI Action Proposals Tab (PAAL Governance) */
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#FFF' }}>
                PAAL AI Policy Action Verification
              </h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                High-consequence autonomous actions proposing external disbursements or auto-generated purchase orders require human oversight.
              </p>
            </div>

            {/* Proposal Filter Tabs */}
            <div style={{ display: 'flex', gap: '0.4rem', background: '#0F172A', padding: '0.25rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              {['ALL', 'PENDING', 'CONFIRMED', 'REJECTED'].map((f) => (
                <button
                  key={f}
                  onClick={() => setProposalFilter(f)}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '6px',
                    border: 'none',
                    background: proposalFilter === f ? 'var(--primary)' : 'transparent',
                    color: proposalFilter === f ? '#FFF' : 'var(--text-muted)',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {filteredProposals.length > 0 ? (
              filteredProposals.map((p) => (
                <div 
                  key={p.id} 
                  className="glass-panel" 
                  style={{ 
                    padding: '1.5rem', 
                    borderLeft: `4px solid ${p.risk_level === 'CRITICAL' || p.risk_level === 'HIGH' ? '#EF4444' : '#6366F1'}` 
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.35rem' }}>
                        <span className="badge badge-indigo">{p.action_type || 'AUTONOMOUS_PROPOSAL'}</span>
                        <span className={`badge ${p.risk_level === 'CRITICAL' || p.risk_level === 'HIGH' ? 'badge-rose' : 'badge-amber'}`}>
                          {p.risk_level || 'MEDIUM'} RISK
                        </span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                          Estimated Impact: <strong style={{ color: '#10B981' }}>₹{parseFloat(p.estimated_spend || 0).toLocaleString()}</strong>
                        </span>
                      </div>

                      <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#FFF' }}>
                        {p.title || 'Autonomous Action Recommendation'}
                      </h3>

                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.5rem 0 0.85rem', lineHeight: 1.5 }}>
                        {p.description || 'AI agent proposed order generation following automated quotation matrix benchmarking.'}
                      </p>

                      <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', display: 'flex', gap: '1.25rem' }}>
                        <span>Source: <strong style={{ color: '#818CF8' }}>{p.source_agent || 'ProcureAI PAAL Engine'}</strong></span>
                        <span>Confidence: <strong>{p.confidence_score ? `${(p.confidence_score * 100).toFixed(1)}%` : '96.4%'}</strong></span>
                        <span>Created: <strong>{new Date(p.created_at || Date.now()).toLocaleDateString()}</strong></span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                      {p.status === 'PENDING' ? (
                        <>
                          <button
                            disabled={actionInProgress === p.id}
                            className="btn btn-emerald"
                            onClick={() => handleProposalAction(p.id, 'CONFIRM')}
                          >
                            <CheckCircle2 size={16} /> Authorize Action
                          </button>
                          <button
                            disabled={actionInProgress === p.id}
                            className="btn btn-secondary"
                            style={{ color: '#EF4444' }}
                            onClick={() => handleProposalAction(p.id, 'REJECT')}
                          >
                            <XCircle size={16} /> Reject
                          </button>
                        </>
                      ) : (
                        <span className={`badge ${p.status === 'CONFIRMED' ? 'badge-emerald' : 'badge-rose'}`} style={{ padding: '0.45rem 0.85rem' }}>
                          {p.status}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                <Bot size={32} color="#6366F1" style={{ margin: '0 auto 0.75rem', opacity: 0.6 }} />
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#FFF' }}>No pending AI Action proposals</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
                  All high-impact autonomous actions are currently in compliance.
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Bulk Action Bar */}
      {selectedPrIds.size > 0 && (
        <div className="bulk-action-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span className="pulse-dot pulse-dot-indigo"></span>
            <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#FFF' }}>
              {selectedPrIds.size} Requisitions Selected
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button
              disabled={bulkActionLoading}
              className="btn btn-emerald"
              onClick={handleBulkApprove}
              style={{ padding: '0.5rem 1.15rem' }}
            >
              {bulkActionLoading ? <RefreshCw size={16} className="spin" /> : <CheckCircle2 size={16} />}
              <span>Approve All Selected ({selectedPrIds.size})</span>
            </button>

            <button
              disabled={bulkActionLoading}
              className="btn btn-secondary"
              style={{ color: '#EF4444', padding: '0.5rem 1.15rem' }}
              onClick={handleBulkReject}
            >
              <XCircle size={16} />
              <span>Reject Selected</span>
            </button>

            <button
              className="btn btn-secondary"
              onClick={() => setSelectedPrIds(new Set())}
              style={{ fontSize: '0.8rem', padding: '0.5rem 0.85rem' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
