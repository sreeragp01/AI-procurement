import React, { useState, useEffect } from 'react';
import { procurementAPI, aiAPI } from '../services/api';
import { 
  CheckCircle2, XCircle, ShieldCheck, Clock, FileText, ArrowRight, 
  UserCheck, AlertTriangle, Bot, ShieldAlert, ExternalLink, Sparkles 
} from 'lucide-react';

export const ApprovalCenter = () => {
  const [activeTab, setActiveTab] = useState('REQUISITIONS');
  const [requests, setRequests] = useState([]);
  const [rules, setRules] = useState([]);
  const [logs, setLogs] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [proposalFilter, setProposalFilter] = useState('ALL');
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
      console.error("Error fetching approval data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      await procurementAPI.approvePurchaseRequest(id, { comments: 'Approved via Enterprise Approval Engine' });
      fetchApprovalData();
    } catch (err) {
      console.error("Approval error:", err);
    }
  };

  const handleReject = async (id) => {
    try {
      await procurementAPI.rejectPurchaseRequest(id, { comments: 'Rejected due to budget constraints' });
      fetchApprovalData();
    } catch (err) {
      console.error("Rejection error:", err);
    }
  };

  const handleProposalAction = async (proposalId, actionType) => {
    setActionInProgress(proposalId);
    try {
      await aiAPI.confirmProposal(proposalId, {
        action: actionType,
        comments: actionType === 'CONFIRM' ? 'Authorized via Approval Center' : 'Rejected via Approval Center'
      });
      await fetchApprovalData();
    } catch (err) {
      console.error("Proposal resolution failed:", err);
      alert(err?.data?.error || err?.message || 'Failed to update proposal state.');
    } finally {
      setActionInProgress(null);
    }
  };

  const pendingProposalsCount = (proposals || []).filter(p => p.status === 'PENDING').length;

  const filteredProposals = (proposals || []).filter(p => {
    if (proposalFilter === 'ALL') return true;
    return p.status === proposalFilter;
  });

  return (
    <div className="page-body">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <span className="badge badge-indigo">Enterprise Governance</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>Rule-Based Approval & PAAL AI Safety Engine</span>
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)' }}>Procurement Approval Center</h1>
        </div>

        {/* Tab Switcher */}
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
            <span>Requisition Approvals</span>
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
              <span style={{
                background: '#EF4444',
                color: '#FFF',
                fontSize: '0.7rem',
                padding: '0.1rem 0.45rem',
                borderRadius: '10px',
                fontWeight: 800
              }}>
                {pendingProposalsCount}
              </span>
            )}
          </button>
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

          {/* Pending Approval Requests */}
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#FFF', marginBottom: '1rem' }}>Pending Requisition Approvals</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '3rem' }}>
            {(requests || []).map((pr) => (
              <div key={pr.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.3rem' }}>
                    <strong style={{ fontSize: '1.1rem', color: '#FFF' }}>{pr.request_number}</strong>
                    <span className={`badge ${pr.priority === 'HIGH' || pr.priority === 'URGENT' ? 'badge-rose' : 'badge-amber'}`}>
                      {pr.priority} PRIORITY
                    </span>
                    <span className="badge badge-indigo">{pr.department_name || 'IT & Engineering'}</span>
                  </div>
                  
                  <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.4rem' }}>
                    {pr.title}
                  </div>

                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', gap: '1.5rem' }}>
                    <span>Requested Budget: <strong style={{ color: '#10B981' }}>₹{parseFloat(pr.total_budget || 0).toLocaleString()}</strong></span>
                    <span>Required By: <strong>{pr.required_by_date}</strong></span>
                    <span>Requested By: <strong>{pr.created_by_email}</strong></span>
                  </div>

                  {pr.line_items && pr.line_items.length > 0 && (
                    <div style={{ marginTop: '0.75rem', padding: '0.5rem 0.75rem', background: '#0F172A', borderRadius: '6px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Line Item: <strong style={{ color: '#FFF' }}>{pr.line_items[0].item_name}</strong> (x{pr.line_items[0].quantity} {pr.line_items[0].unit_of_measure}) @ ₹{parseFloat(pr.line_items[0].target_unit_price || 0).toLocaleString()}
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  {pr.status === 'APPROVED' ? (
                    <span className="badge badge-emerald" style={{ padding: '0.5rem 1rem' }}><CheckCircle2 size={16} /> APPROVED</span>
                  ) : pr.status === 'REJECTED' ? (
                    <span className="badge badge-rose" style={{ padding: '0.5rem 1rem' }}><XCircle size={16} /> REJECTED</span>
                  ) : (
                    <>
                      <button className="btn btn-emerald" onClick={() => handleApprove(pr.id)}>
                        <CheckCircle2 size={16} /> Approve PR
                      </button>
                      <button className="btn btn-secondary" style={{ color: '#EF4444' }} onClick={() => handleReject(pr.id)}>
                        <XCircle size={16} /> Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF', margin: '0 0 0.25rem 0' }}>
                Staged AI Action Proposals
              </h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                High-consequence autonomous actions staged by the AI Copilot requiring human confirmation per PAAL safety policy.
              </p>
            </div>

            {/* Filter Pills */}
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              {['ALL', 'PENDING', 'EXECUTED', 'REJECTED', 'EXPIRED'].map(filter => (
                <button
                  key={filter}
                  onClick={() => setProposalFilter(filter)}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '16px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    border: '1px solid var(--border-color)',
                    background: proposalFilter === filter ? 'rgba(99, 102, 241, 0.25)' : 'transparent',
                    color: proposalFilter === filter ? '#C7D2FE' : 'var(--text-dim)',
                    cursor: 'pointer'
                  }}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          {filteredProposals.length === 0 ? (
            <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Bot size={36} color="#6366F1" style={{ margin: '0 auto 0.75rem auto', display: 'block', opacity: 0.7 }} />
              <div style={{ fontSize: '1rem', fontWeight: 700, color: '#FFF', marginBottom: '0.35rem' }}>No Proposals Found</div>
              <p style={{ fontSize: '0.85rem', maxWidth: '400px', margin: '0 auto' }}>
                {proposalFilter === 'PENDING' 
                  ? 'All autonomous AI action proposals have been processed.' 
                  : 'Ask the AI Copilot to stage a procurement request (e.g. "Create an RFQ for 50 laptops").'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {filteredProposals.map(p => {
                const payload = p.payload || {};
                const isPending = p.status === 'PENDING';
                const isExecuted = p.status === 'EXECUTED';
                const isRejected = p.status === 'REJECTED';
                const isExpired = p.status === 'EXPIRED';

                return (
                  <div 
                    key={p.id} 
                    className="glass-panel" 
                    style={{ 
                      padding: '1.5rem',
                      borderLeft: isPending ? '4px solid #6366F1' : isExecuted ? '4px solid #10B981' : '4px solid #64748B'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.3rem' }}>
                          <span className="badge badge-indigo" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                            <ShieldAlert size={13} /> {p.paal_level || 'LEVEL_4_COMMITMENT'}
                          </span>
                          <strong style={{ fontSize: '0.85rem', color: '#94A3B8', fontFamily: 'monospace' }}>
                            ID: {p.id.slice(0, 8)}...
                          </strong>
                          <span style={{
                            padding: '0.2rem 0.6rem',
                            borderRadius: '12px',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            background: isPending ? 'rgba(245, 158, 11, 0.15)' : isExecuted ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                            color: isPending ? '#F59E0B' : isExecuted ? '#34D399' : '#F87171',
                            border: `1px solid ${isPending ? 'rgba(245, 158, 11, 0.3)' : isExecuted ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
                          }}>
                            {p.status}
                          </span>
                        </div>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#FFF', margin: '0.2rem 0' }}>
                          {payload.title || p.action_type}
                        </h3>
                      </div>

                      {/* Expiration Info */}
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', justifyContent: 'flex-end' }}>
                          <Clock size={13} />
                          <span>Expires: {new Date(p.expires_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '0.15rem' }}>
                          Created: {new Date(p.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    {/* Parameter Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem', marginBottom: '1rem' }}>
                      <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '0.65rem 0.85rem', borderRadius: '6px' }}>
                        <span style={{ fontSize: '0.72rem', color: '#94A3B8', display: 'block' }}>REQUISITION QUANTITY</span>
                        <strong style={{ fontSize: '0.9rem', color: '#FFF' }}>{payload.quantity || 10} Units ({payload.category_name || 'IT Hardware'})</strong>
                      </div>
                      <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '0.65rem 0.85rem', borderRadius: '6px' }}>
                        <span style={{ fontSize: '0.72rem', color: '#94A3B8', display: 'block' }}>ESTIMATED BUDGET</span>
                        <strong style={{ fontSize: '0.9rem', color: '#10B981' }}>₹{parseFloat(payload.budget || 0).toLocaleString()}</strong>
                      </div>
                      <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '0.65rem 0.85rem', borderRadius: '6px' }}>
                        <span style={{ fontSize: '0.72rem', color: '#94A3B8', display: 'block' }}>ORGANIZATION</span>
                        <strong style={{ fontSize: '0.9rem', color: '#818CF8' }}>{p.organization_name || 'Active Tenant'}</strong>
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255, 255, 255, 0.06)', paddingTop: '0.85rem' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                        Optimistic Lock Version: <code>v{p.version || 1}</code>
                      </div>

                      {isPending ? (
                        <div style={{ display: 'flex', gap: '0.65rem' }}>
                          <button 
                            className="btn btn-secondary"
                            onClick={() => handleProposalAction(p.id, 'REJECT')}
                            disabled={actionInProgress === p.id}
                            style={{ fontSize: '0.8rem', padding: '0.45rem 0.9rem', color: '#EF4444' }}
                          >
                            <XCircle size={15} /> Reject
                          </button>
                          <button 
                            className="btn btn-emerald"
                            onClick={() => handleProposalAction(p.id, 'CONFIRM')}
                            disabled={actionInProgress === p.id}
                            style={{ fontSize: '0.8rem', padding: '0.45rem 1.1rem' }}
                          >
                            <CheckCircle2 size={15} /> {actionInProgress === p.id ? 'Authorizing...' : 'Confirm & Dispatch RFQ'}
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: isExecuted ? '#34D399' : '#94A3B8', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          {isExecuted && <CheckCircle2 size={15} />}
                          Status: {p.status}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
