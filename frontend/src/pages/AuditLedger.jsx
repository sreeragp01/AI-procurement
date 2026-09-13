import React, { useState, useEffect } from 'react';
import { auditAPI } from '../services/api';
import { 
  ShieldCheck, Bot, User, Cpu, Search, Filter, Download, 
  ExternalLink, Clock, Hash, AlertTriangle, Eye, ChevronRight, CheckCircle2, ShieldAlert
} from 'lucide-react';

export const AuditLedger = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [actorFilter, setActorFilter] = useState('ALL');
  const [eventTypeFilter, setEventTypeFilter] = useState('ALL');
  const [selectedEvent, setSelectedEvent] = useState(null);

  useEffect(() => {
    fetchAuditEvents();
  }, []);

  const fetchAuditEvents = async () => {
    try {
      setLoading(true);
      const res = await auditAPI.getEvents();
      const eventList = Array.isArray(res.data) 
        ? res.data 
        : (res.data?.results || []);
      setEvents(Array.isArray(eventList) ? eventList : []);
    } catch (err) {
      console.error("Error fetching audit events:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredEvents = (events || []).filter(e => {
    const matchesSearch = 
      (e.event_type || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.correlation_id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.actor_email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.entity_id || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesActor = actorFilter === 'ALL' || e.actor_type === actorFilter;
    const matchesType = eventTypeFilter === 'ALL' || e.event_type === eventTypeFilter;

    return matchesSearch && matchesActor && matchesType;
  });

  // KPIs
  const totalEvents = events.length;
  const aiEvents = events.filter(e => e.actor_type === 'AI').length;
  const humanEvents = events.filter(e => e.actor_type === 'HUMAN').length;
  const securityInterceptions = events.filter(e => 
    e.event_type?.includes('REDACTED') || e.event_type?.includes('DENIED') || e.event_type?.includes('HARD_STOP')
  ).length;

  const getActorBadge = (actorType) => {
    switch (actorType) {
      case 'AI':
        return (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.2rem 0.6rem',
            borderRadius: '12px',
            fontSize: '0.72rem',
            fontWeight: 800,
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.2) 0%, rgba(79, 70, 229, 0.3) 100%)',
            color: '#818CF8',
            border: '1px solid rgba(99, 102, 241, 0.4)',
            boxShadow: '0 0 10px rgba(99, 102, 241, 0.2)'
          }}>
            <Bot size={12} /> AI AGENT
          </span>
        );
      case 'HUMAN':
        return (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.2rem 0.6rem',
            borderRadius: '12px',
            fontSize: '0.72rem',
            fontWeight: 800,
            background: 'rgba(51, 65, 85, 0.4)',
            color: '#CBD5E1',
            border: '1px solid #475569'
          }}>
            <User size={12} /> HUMAN
          </span>
        );
      default:
        return (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.2rem 0.6rem',
            borderRadius: '12px',
            fontSize: '0.72rem',
            fontWeight: 800,
            background: 'rgba(16, 185, 129, 0.15)',
            color: '#34D399',
            border: '1px solid rgba(16, 185, 129, 0.3)'
          }}>
            <Cpu size={12} /> SYSTEM
          </span>
        );
    }
  };

  const getEventBadgeClass = (eventType = '') => {
    if (eventType.includes('CONFIRMED') || eventType.includes('APPROVED')) return 'badge-emerald';
    if (eventType.includes('REJECTED') || eventType.includes('DENIED')) return 'badge-rose';
    if (eventType.includes('REDACTED') || eventType.includes('HARD_STOP')) return 'badge-amber';
    return 'badge-indigo';
  };

  const exportCSV = () => {
    const headers = ['Timestamp', 'Event Type', 'Actor Type', 'Actor Email', 'Organization', 'Correlation ID', 'Entity Type', 'Entity ID'];
    const rows = filteredEvents.map(e => [
      e.timestamp,
      e.event_type,
      e.actor_type,
      e.actor_email || '',
      e.organization_name || '',
      e.correlation_id || '',
      e.entity_type || '',
      e.entity_id || ''
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `procurement_audit_ledger_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="page-body">
      {/* Page Title & Breadcrumb */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <span className="badge badge-indigo">Enterprise Governance v5.0</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>Immutable Compliance & AI Safety Ledger</span>
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)' }}>Audit & Compliance Ledger</h1>
        </div>

        <button 
          onClick={exportCSV}
          className="btn btn-secondary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem' }}
        >
          <Download size={15} /> Export Audit Report (CSV)
        </button>
      </div>

      {/* KPI Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Audit Entries</span>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#FFF', margin: '0.3rem 0' }}>{totalEvents}</div>
          <div style={{ fontSize: '0.78rem', color: '#10B981', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <CheckCircle2 size={14} /> Immutable Ledger Synchronized
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem', borderLeft: '3px solid #6366F1' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#818CF8', textTransform: 'uppercase' }}>AI Agent Interventions</span>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#FFF', margin: '0.3rem 0' }}>{aiEvents}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Proposals & Evaluations (PAAL Governed)
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem', borderLeft: '3px solid #38BDF8' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38BDF8', textTransform: 'uppercase' }}>Human User Actions</span>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#FFF', margin: '0.3rem 0' }}>{humanEvents}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Authorized Sign-offs & Confirmations
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem', borderLeft: '3px solid #F59E0B' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#F59E0B', textTransform: 'uppercase' }}>Safety Interceptions</span>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#F59E0B', margin: '0.3rem 0' }}>{securityInterceptions}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            PII Redactions & Financial Hard-Stops
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-panel" style={{ padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Search */}
        <div style={{ position: 'relative', width: '320px' }}>
          <Search size={15} color="var(--text-dim)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input 
            type="text" 
            placeholder="Search Event, Correlation ID, Actor..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-input"
            style={{ width: '100%', paddingLeft: '36px', height: '36px', fontSize: '0.8rem' }}
          />
        </div>

        {/* Actor Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>ACTOR:</span>
          {['ALL', 'AI', 'HUMAN', 'SYSTEM'].map(actor => (
            <button
              key={actor}
              onClick={() => setActorFilter(actor)}
              style={{
                padding: '0.3rem 0.65rem',
                borderRadius: '14px',
                fontSize: '0.72rem',
                fontWeight: 700,
                border: '1px solid var(--border-color)',
                background: actorFilter === actor ? 'rgba(99, 102, 241, 0.25)' : 'transparent',
                color: actorFilter === actor ? '#C7D2FE' : 'var(--text-dim)',
                cursor: 'pointer'
              }}
            >
              {actor}
            </button>
          ))}
        </div>

        {/* Event Type Select */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Filter size={14} color="var(--text-dim)" />
          <select 
            value={eventTypeFilter}
            onChange={(e) => setEventTypeFilter(e.target.value)}
            className="form-select"
            style={{ fontSize: '0.78rem', height: '34px', padding: '0.2rem 0.6rem' }}
          >
            <option value="ALL">All Event Types</option>
            <option value="AI_PROPOSAL_STAGED">AI_PROPOSAL_STAGED</option>
            <option value="AI_PROPOSAL_CONFIRMED">AI_PROPOSAL_CONFIRMED</option>
            <option value="AI_PROPOSAL_REJECTED">AI_PROPOSAL_REJECTED</option>
            <option value="AI_PAYLOAD_REDACTED">AI_PAYLOAD_REDACTED</option>
            <option value="PR_APPROVED">PR_APPROVED</option>
            <option value="TENANT_ACCESS_DENIED">TENANT_ACCESS_DENIED</option>
          </select>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="glass-panel" style={{ padding: '1.5rem', overflowX: 'auto' }}>
        <table className="custom-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Actor</th>
              <th>Event Type</th>
              <th>Organization</th>
              <th>Entity Type / ID</th>
              <th>Correlation ID</th>
              <th style={{ textAlign: 'right' }}>Payload</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  Loading enterprise audit events...
                </td>
              </tr>
            ) : filteredEvents.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                  No audit events found matching filters.
                </td>
              </tr>
            ) : (
              filteredEvents.map(e => (
                <tr key={e.id}>
                  <td style={{ fontSize: '0.78rem', color: 'var(--text-dim)', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Clock size={12} />
                      <span>{new Date(e.timestamp).toLocaleString()}</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      {getActorBadge(e.actor_type)}
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                        {e.actor_email}
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${getEventBadgeClass(e.event_type)}`} style={{ fontSize: '0.72rem' }}>
                      {e.event_type}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.8rem', color: '#FFF' }}>
                    {e.organization_name}
                  </td>
                  <td>
                    {e.entity_type ? (
                      <div style={{ fontSize: '0.78rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>{e.entity_type}:</span>{' '}
                        <strong style={{ color: '#C7D2FE', fontFamily: 'monospace' }}>
                          {e.entity_id ? e.entity_id.slice(0, 8) + '...' : 'N/A'}
                        </strong>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>Global</span>
                    )}
                  </td>
                  <td>
                    {e.correlation_id ? (
                      <span style={{ 
                        fontSize: '0.72rem', 
                        fontFamily: 'monospace', 
                        background: 'rgba(0,0,0,0.3)', 
                        padding: '0.2rem 0.45rem', 
                        borderRadius: '4px',
                        color: '#94A3B8'
                      }}>
                        {e.correlation_id.slice(0, 10)}...
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>None</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button 
                      onClick={() => setSelectedEvent(e)}
                      className="btn btn-secondary" 
                      style={{ fontSize: '0.72rem', padding: '0.25rem 0.55rem' }}
                    >
                      <Eye size={12} /> View JSON
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* JSON Metadata Inspection Modal */}
      {selectedEvent && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
          padding: '1.5rem'
        }}>
          <div className="glass-panel" style={{ width: '650px', maxHeight: '85vh', display: 'flex', flexDirection: 'column', border: '1px solid #6366F1' }}>
            <div style={{ padding: '1.25rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldAlert size={18} color="#818CF8" />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#FFF', margin: 0 }}>
                  Audit Event Payload Inspection
                </h3>
              </div>
              <button 
                onClick={() => setSelectedEvent(null)}
                className="btn btn-secondary" 
                style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
              >
                Close
              </button>
            </div>

            <div style={{ padding: '1.25rem', overflowY: 'auto', flex: 1 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem', fontSize: '0.82rem' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>EVENT TYPE</span>
                  <strong style={{ color: '#FFF' }}>{selectedEvent.event_type}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>ACTOR</span>
                  <strong style={{ color: '#818CF8' }}>{selectedEvent.actor_email} ({selectedEvent.actor_type})</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>CORRELATION ID</span>
                  <code style={{ fontSize: '0.75rem', color: '#38BDF8' }}>{selectedEvent.correlation_id || 'N/A'}</code>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem' }}>IP ADDRESS</span>
                  <span style={{ color: '#CBD5E1' }}>{selectedEvent.ip_address || 'Internal Server'}</span>
                </div>
              </div>

              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.72rem', marginBottom: '0.35rem' }}>
                STRUCTURED METADATA PAYLOAD
              </span>
              <pre style={{
                background: '#090D16',
                border: '1px solid var(--border-color)',
                padding: '1rem',
                borderRadius: '8px',
                color: '#34D399',
                fontSize: '0.78rem',
                overflowX: 'auto',
                lineHeight: 1.4
              }}>
                {JSON.stringify(selectedEvent.metadata || {}, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
