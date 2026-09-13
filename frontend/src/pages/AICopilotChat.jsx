import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { aiAPI } from '../services/api';
import { 
  Bot, Send, Sparkles, User, HelpCircle, ShieldAlert, CheckCircle2, 
  XCircle, Clock, ArrowRight, ExternalLink, AlertTriangle, Layers, Building2 
} from 'lucide-react';

const AIProposalWidget = ({ actionData, onProposalUpdated }) => {
  const navigate = useNavigate();
  const proposal = actionData?.proposal;
  const proposalId = actionData?.proposal_id || proposal?.id;
  const payload = proposal?.payload || {};
  const vendors = actionData?.assigned_vendors || [];
  const approvalChain = actionData?.approval_chain || [];

  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [executionResult, setExecutionResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [timeLeft, setTimeLeft] = useState('');
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    if (!proposal?.expires_at) return;

    const updateCountdown = () => {
      const diff = new Date(proposal.expires_at).getTime() - new Date().getTime();
      if (diff <= 0) {
        setTimeLeft('Expired');
        setIsExpired(true);
      } else {
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        setTimeLeft(`${mins}m ${secs < 10 ? '0' : ''}${secs}s`);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [proposal?.expires_at]);

  const handleAction = async (actionType) => {
    if (!proposalId) return;
    setSubmitting(true);
    setErrorMessage('');
    try {
      const res = await aiAPI.confirmProposal(proposalId, {
        action: actionType,
        comments: comments || (actionType === 'CONFIRM' ? 'Confirmed via AI Copilot Chat' : 'Rejected by user')
      });
      setExecutionResult(res.data);
      if (onProposalUpdated) {
        onProposalUpdated(res.data);
      }
    } catch (err) {
      console.error("Proposal action failed:", err);
      setErrorMessage(err?.data?.error || err?.message || 'Action failed. Please verify proposal state.');
    } finally {
      setSubmitting(false);
    }
  };

  if (executionResult) {
    const isExecuted = executionResult.status === 'EXECUTED';
    return (
      <div style={{
        marginTop: '1rem',
        padding: '1.25rem',
        borderRadius: 'var(--radius-md)',
        background: isExecuted ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
        border: `1px solid ${isExecuted ? '#10B981' : '#EF4444'}`,
        color: '#FFF'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem' }}>
          {isExecuted ? <CheckCircle2 size={20} color="#10B981" /> : <XCircle size={20} color="#EF4444" />}
          <strong style={{ fontSize: '1rem', color: isExecuted ? '#34D399' : '#F87171' }}>
            {isExecuted ? 'Proposal Executed & Committed' : 'Proposal Rejected'}
          </strong>
        </div>
        <p style={{ fontSize: '0.85rem', color: '#E2E8F0', margin: '0 0 0.85rem 0' }}>
          {executionResult.message || `Action ${executionResult.status} successfully logged to Audit Ledger.`}
        </p>
        {isExecuted && (
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            {executionResult.request_number && (
              <button 
                onClick={() => navigate('/purchase-requests')}
                className="btn btn-secondary" 
                style={{ fontSize: '0.78rem', padding: '0.4rem 0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <span>View {executionResult.request_number}</span>
                <ExternalLink size={13} />
              </button>
            )}
            {executionResult.rfq_number && (
              <button 
                onClick={() => navigate('/rfqs')}
                className="btn btn-primary" 
                style={{ fontSize: '0.78rem', padding: '0.4rem 0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <span>View {executionResult.rfq_number}</span>
                <ExternalLink size={13} />
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{
      marginTop: '1rem',
      padding: '1.25rem',
      borderRadius: 'var(--radius-md)',
      background: 'rgba(15, 23, 42, 0.95)',
      border: '1px solid #6366F1',
      boxShadow: '0 8px 24px rgba(99, 102, 241, 0.25)',
      color: '#FFF'
    }}>
      {/* Proposal Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', paddingBottom: '0.65rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ShieldAlert size={18} color="#818CF8" />
          <span style={{ fontSize: '0.85rem', fontWeight: 800, letterSpacing: '0.05em', color: '#818CF8' }}>
            PAAL LEVEL 4: COMMITMENT GATE
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: isExpired ? '#EF4444' : '#F59E0B', fontWeight: 700 }}>
          <Clock size={14} />
          <span>TTL: {timeLeft}</span>
        </div>
      </div>

      {/* Structured Parameters */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
        <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.6rem 0.8rem', borderRadius: '6px' }}>
          <span style={{ fontSize: '0.7rem', color: '#94A3B8', display: 'block' }}>REQUISITION ITEM</span>
          <strong style={{ fontSize: '0.88rem', color: '#FFF' }}>{payload.quantity || 10}x {payload.category_name || 'IT Hardware'}</strong>
        </div>
        <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.6rem 0.8rem', borderRadius: '6px' }}>
          <span style={{ fontSize: '0.7rem', color: '#94A3B8', display: 'block' }}>TARGET BUDGET</span>
          <strong style={{ fontSize: '0.88rem', color: '#34D399' }}>₹{(parseFloat(payload.budget || 0)).toLocaleString()}</strong>
        </div>
        <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.6rem 0.8rem', borderRadius: '6px' }}>
          <span style={{ fontSize: '0.7rem', color: '#94A3B8', display: 'block' }}>ESTIMATED APPROVAL</span>
          <strong style={{ fontSize: '0.88rem', color: '#818CF8' }}>{approvalChain.join(' ➔ ') || 'PROCUREMENT_MANAGER'}</strong>
        </div>
      </div>

      {/* Matched Vendors Chips */}
      {vendors.length > 0 && (
        <div style={{ marginBottom: '1rem' }}>
          <span style={{ fontSize: '0.72rem', color: '#94A3B8', display: 'block', marginBottom: '0.4rem' }}>INVITED BIDDERS:</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {vendors.map((v, i) => (
              <span key={i} style={{ 
                fontSize: '0.75rem', 
                background: 'rgba(99, 102, 241, 0.2)', 
                color: '#C7D2FE', 
                padding: '0.25rem 0.6rem', 
                borderRadius: '12px',
                border: '1px solid rgba(99, 102, 241, 0.3)'
              }}>
                {v.company_name} ({v.score}★)
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Confirmation Input & Actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
        <input 
          type="text"
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          placeholder="Add optional justification / notes (e.g. 'Approved for Q3 expansion')"
          className="form-input"
          style={{ fontSize: '0.8rem', height: '34px', background: 'rgba(0,0,0,0.3)' }}
          disabled={submitting || isExpired}
        />

        {errorMessage && (
          <div style={{ fontSize: '0.78rem', color: '#F87171', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <AlertTriangle size={14} /> {errorMessage}
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
          <button 
            className="btn btn-secondary" 
            onClick={() => handleAction('REJECT')}
            disabled={submitting || isExpired}
            style={{ fontSize: '0.8rem', padding: '0.45rem 0.9rem', color: '#F87171' }}
          >
            <XCircle size={15} /> Reject
          </button>
          <button 
            className="btn btn-primary" 
            onClick={() => handleAction('CONFIRM')}
            disabled={submitting || isExpired}
            style={{ 
              fontSize: '0.8rem', 
              padding: '0.45rem 1.1rem',
              background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
              borderColor: '#10B981',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)'
            }}
          >
            <CheckCircle2 size={15} /> {submitting ? 'Executing...' : 'Confirm & Dispatch RFQ'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const AICopilotChat = () => {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: "Hello! I am your AI Procurement Copilot. Ask me anything about your spend analytics, vendor scores, delayed orders, or expiring contracts. You can also command me to draft requisitions and dispatch competitive RFQs."
    }
  ]);
  const [loading, setLoading] = useState(false);

  const samplePrompts = [
    "Create an RFQ for 50 Dell laptops under ₹4,000,000.",
    "Can I award this contract with only two quotations?",
    "Which vendor has the lowest average price?",
    "Which contracts expire next month?"
  ];

  const handleSend = async (textToSend = null) => {
    const activeQuery = textToSend || query;
    if (!activeQuery.trim()) return;

    const userMsg = { sender: 'user', text: activeQuery };
    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setQuery('');
    setLoading(true);

    try {
      const res = await aiAPI.copilotChat(activeQuery);
      const aiMsg = { 
        sender: 'ai', 
        text: res?.data?.reply || res?.data?.query || "No response received.",
        action_executed: res?.data?.action_executed,
        action_data: res?.data?.action_data
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error("Copilot Chat error:", err);
      setMessages(prev => [...prev, { sender: 'ai', text: "Error connecting to AI Copilot engine." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '920px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: '16px',
          background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 20px var(--primary-glow)',
          marginBottom: '0.75rem'
        }}>
          <Bot size={28} color="#FFF" />
        </div>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#FFF' }}>AI Procurement Copilot Assistant</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
          Query your relational database, inspect supplier performance, and stage governed autonomous RFQs.
        </p>
      </div>

      {/* Chat Container */}
      <div className="glass-panel" style={{ padding: '1.5rem', minHeight: '450px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        {/* Messages List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', overflowY: 'auto', maxHeight: '520px', paddingRight: '0.5rem' }}>
          {messages.map((m, idx) => (
            <div 
              key={idx} 
              style={{
                display: 'flex',
                gap: '0.85rem',
                alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: m.action_data?.requires_confirmation ? '92%' : '82%'
              }}
            >
              {m.sender === 'ai' && (
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #6366F1 0%, #10B981 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Sparkles size={16} color="#FFF" />
                </div>
              )}

              <div style={{ flex: 1 }}>
                <div style={{
                  padding: '0.9rem 1.15rem',
                  borderRadius: 'var(--radius-md)',
                  background: m.sender === 'user' ? 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)' : 'rgba(30, 41, 59, 0.8)',
                  color: '#FFF',
                  fontSize: '0.9rem',
                  lineHeight: 1.5,
                  whiteSpace: 'pre-line',
                  border: m.sender === 'user' ? 'none' : '1px solid var(--border-color)'
                }}>
                  {m.text}
                </div>

                {/* Staged AI Proposal Confirmation Gate */}
                {m.action_data?.requires_confirmation && (
                  <AIProposalWidget 
                    actionData={m.action_data} 
                    onProposalUpdated={() => {}}
                  />
                )}
              </div>

              {m.sender === 'user' && (
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: '#334155',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  fontWeight: 700,
                  fontSize: '0.8rem'
                }}>
                  U
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div style={{ display: 'flex', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem', fontStyle: 'italic', alignItems: 'center' }}>
              <Sparkles size={16} className="animate-spin" /> Copilot scanning procurement records and evaluating policy...
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div style={{ marginTop: '1.25rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <input 
              type="text" 
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              className="form-input" 
              placeholder="Ask Copilot a question or issue an action (e.g. 'Create an RFQ for 50 Dell laptops under ₹4,000,000')" 
              style={{ flex: 1 }}
            />
            <button className="btn btn-primary" onClick={() => handleSend()} disabled={loading}>
              <Send size={16} /> Send
            </button>
          </div>
        </div>
      </div>

      {/* Quick Suggestion Chips */}
      <div>
        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-dim)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          <HelpCircle size={14} /> Try asking these sample queries:
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {samplePrompts.map((prompt, i) => (
            <button 
              key={i} 
              className="btn btn-secondary" 
              style={{ fontSize: '0.78rem', padding: '0.4rem 0.85rem', borderRadius: '20px' }}
              onClick={() => handleSend(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
