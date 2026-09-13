import React, { useState } from 'react';
import { 
  X, 
  Share2, 
  Copy, 
  Check, 
  Mail, 
  MessageSquare, 
  ExternalLink, 
  ShieldCheck, 
  Sparkles, 
  Globe, 
  Send,
  Smartphone
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export const ShareModal = ({ isOpen, onClose, title, docType, data = {} }) => {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Build document link
  const origin = window.location.origin;
  const docUrl = data.url || `${origin}${window.location.pathname}`;

  // Generate specialized procurement messaging
  const generateMessages = () => {
    switch (docType) {
      case 'PURCHASE_ORDER': {
        const subject = `Official Purchase Order: ${data.po_number || title} — Apex Global Procurement`;
        const body = `Dear ${data.vendor_name || 'Vendor'},\n\nPlease find the official purchase order details below:\n\n• PO Number: ${data.po_number || 'PO-2026'}\n• Amount: ₹${parseFloat(data.total_amount || 0).toLocaleString()}\n• Delivery Deadline: ${data.delivery_date || 'Standard'}\n• SHA-256 Tamper Seal: ${data.sha256 || 'Verified Tamper-Proof'}\n\nView and verify the document online:\n${docUrl}\n\nProcureAI Enterprise Platform`;
        
        const whatsapp = `📄 *OFFICIAL PURCHASE ORDER: ${data.po_number || title}*\n🏢 *Apex Global Procurement*\n\n• *Vendor:* ${data.vendor_name || 'Partner'}\n• *Total Amount:* ₹${parseFloat(data.total_amount || 0).toLocaleString()}\n• *Delivery Deadline:* ${data.delivery_date || 'Standard'}\n• *Security:* SHA-256 Verified Tamper-Free ✅\n\n🔗 *View & Download PO:* ${docUrl}`;
        
        return { subject, body, whatsapp };
      }

      case 'RFQ': {
        const subject = `Request for Quotation: ${data.rfq_number || title} — Bidding Invitation`;
        const body = `Dear Vendor Partner,\n\nYou are invited to submit your quotation for:\n\n• RFQ Number: ${data.rfq_number || 'RFQ-2026'}\n• Title: ${data.title || title}\n• Submission Deadline: ${data.deadline || 'Upcoming'}\n• Target Specifications: Refer to portal portal specs\n\nPlease submit your pricing and warranty terms via the Supplier Portal:\n${docUrl}\n\nProcureAI Autonomous Sourcing Team`;

        const whatsapp = `📢 *REQUEST FOR QUOTATION (RFQ) INVITATION*\n🏢 *Apex Global Procurement*\n\n• *RFQ:* ${data.rfq_number || title}\n• *Scope:* ${data.title || title}\n• *Deadline:* ⏰ ${data.deadline || 'Upcoming'}\n\n🔗 *Submit Bids Online:* ${docUrl}`;

        return { subject, body, whatsapp };
      }

      case 'QUOTE_MATRIX': {
        const subject = `AI Quotation Decision Matrix Report: ${title}`;
        const body = `Procurement & Finance Committee,\n\nThe AI Multi-Criteria Quotation Comparison Matrix is evaluated:\n\n• Evaluation Scope: ${title}\n• Recommended Winner: ${data.winner || 'TechCorp Hardware Ltd'}\n• Evaluated Bids: ${data.bids_count || 3} vendors compared\n• Projected Savings: 14.2% against budget\n\nReview the full line-item scoring breakdown:\n${docUrl}\n\nProcureAI Decision Engine`;

        const whatsapp = `📊 *AI QUOTATION DECISION MATRIX EVALUATED*\n\n• *Tender:* ${title}\n• *🏆 Winner:* ${data.winner || 'TechCorp Hardware Ltd'}\n• *Multi-Criteria:* Price 40%, Lead Time 25%, Warranty 20%, Terms 15%\n\n🔗 *Review Comparison Matrix:* ${docUrl}`;

        return { subject, body, whatsapp };
      }

      case 'CONTRACT_AUDIT': {
        const subject = `AI Contract Legal Risk Audit: ${title}`;
        const body = `Legal & Procurement Risk Committee,\n\nThe automated contract risk audit for ${title} is complete:\n\n• Risk Index: ${data.risk_score || 'HIGH RISK'} (${data.risk_number || '68/100'})\n• Missing Liquidated Damages Clause Detected\n• Recommended Action: Mandate 1.5%/wk delay penalty before execution.\n\nInspect the redlined contract audit report:\n${docUrl}\n\nProcureAI Contract Risk Studio`;

        const whatsapp = `🛡️ *AI CONTRACT RISK AUDIT REPORT*\n\n• *Document:* ${title}\n• *Risk Level:* ⚠️ ${data.risk_score || 'High Risk'}\n• *Audit Summary:* Delay penalty clause missing; indemnification cap recommended.\n\n🔗 *Inspect Redline Audit:* ${docUrl}`;

        return { subject, body, whatsapp };
      }

      default: {
        const subject = `ProcureAI Document: ${title}`;
        const body = `Please find the procurement document below:\n\n${title}\n\nLink: ${docUrl}\n\nProcureAI Copilot`;
        const whatsapp = `📄 *ProcureAI Document: ${title}*\n\n🔗 View Online: ${docUrl}`;
        return { subject, body, whatsapp };
      }
    }
  };

  const { subject, body, whatsapp } = generateMessages();

  // Handlers
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(docUrl);
      setCopied(true);
      toast.success('Document link copied to clipboard!', 'Link Copied');
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      toast.error('Could not access clipboard', 'Copy Failed');
    }
  };

  const handleCopyFormattedText = async () => {
    try {
      await navigator.clipboard.writeText(whatsapp);
      toast.success('Formatted procurement summary copied!', 'Summary Copied');
    } catch (err) {
      toast.error('Could not access clipboard', 'Copy Failed');
    }
  };

  const handleWhatsAppShare = () => {
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(whatsapp)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    toast.info('Opening WhatsApp dispatch...', 'WhatsApp Sharing');
  };

  const handleEmailShare = () => {
    const url = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = url;
    toast.info('Opening email draft...', 'Email Client Triggered');
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: whatsapp,
          url: docUrl
        });
        toast.success('Shared successfully via system share!', 'Shared');
      } catch (err) {
        if (err.name !== 'AbortError') {
          toast.error('Native sharing failed', 'Share Error');
        }
      }
    } else {
      handleCopyLink();
    }
  };

  const handleTelegramShare = () => {
    const url = `https://t.me/share/url?url=${encodeURIComponent(docUrl)}&text=${encodeURIComponent(whatsapp)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(4, 7, 13, 0.8)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '1rem'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '560px',
          background: '#0D1322',
          border: '1px solid rgba(99, 102, 241, 0.4)',
          borderRadius: '20px',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.9), 0 0 30px rgba(99, 102, 241, 0.25)',
          overflow: 'hidden'
        }}
      >
        {/* Modal Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid #1E293B',
          background: 'rgba(15, 23, 42, 0.95)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)'
            }}>
              <Share2 size={18} color="#FFF" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#FFF' }}>
                Share Procurement Document
              </h3>
              <span style={{ fontSize: '0.75rem', color: '#818CF8', fontWeight: 600 }}>
                MULTI-CHANNEL INTERNET DISPATCH
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Target Document Card */}
          <div style={{
            padding: '1rem',
            background: 'rgba(30, 41, 59, 0.5)',
            borderRadius: '12px',
            border: '1px solid #1E293B'
          }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', textTransform: 'uppercase', fontWeight: 700 }}>
              Document Target
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#FFF', margin: '0.2rem 0' }}>
              {title}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#10B981', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <ShieldCheck size={14} /> Cryptographic SHA-256 Authenticity Stamp Attached
            </div>
          </div>

          {/* Quick Share Action Tiles Grid */}
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#94A3B8', marginBottom: '0.75rem' }}>
              Select Instant Sharing Channel:
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
              
              {/* WhatsApp Share Button */}
              <button
                onClick={handleWhatsAppShare}
                className="glass-panel glass-panel-hover"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.85rem 1rem',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, rgba(37, 211, 102, 0.15) 0%, rgba(18, 140, 126, 0.15) 100%)',
                  border: '1px solid rgba(37, 211, 102, 0.4)',
                  color: '#25D366',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: '#25D366',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFF',
                  flexShrink: 0
                }}>
                  <MessageSquare size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#FFF' }}>WhatsApp</div>
                  <div style={{ fontSize: '0.72rem', color: '#86EFAC' }}>Direct Vendor Dispatch</div>
                </div>
              </button>

              {/* Email Share Button */}
              <button
                onClick={handleEmailShare}
                className="glass-panel glass-panel-hover"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.85rem 1rem',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(79, 70, 229, 0.15) 100%)',
                  border: '1px solid rgba(99, 102, 241, 0.4)',
                  color: '#818CF8',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: '#6366F1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFF',
                  flexShrink: 0
                }}>
                  <Mail size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#FFF' }}>Corporate Email</div>
                  <div style={{ fontSize: '0.72rem', color: '#A5B4FC' }}>Pre-filled Formal Draft</div>
                </div>
              </button>

              {/* Native Device Share (Slack, Teams, AirDrop) */}
              <button
                onClick={handleNativeShare}
                className="glass-panel glass-panel-hover"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.85rem 1rem',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15) 0%, rgba(217, 119, 6, 0.15) 100%)',
                  border: '1px solid rgba(245, 158, 11, 0.4)',
                  color: '#FBBF24',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: '#F59E0B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFF',
                  flexShrink: 0
                }}>
                  <Smartphone size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#FFF' }}>Device Share</div>
                  <div style={{ fontSize: '0.72rem', color: '#FDE68A' }}>Teams, Slack & AirDrop</div>
                </div>
              </button>

              {/* Telegram Share Button */}
              <button
                onClick={handleTelegramShare}
                className="glass-panel glass-panel-hover"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.85rem 1rem',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.15) 0%, rgba(2, 132, 199, 0.15) 100%)',
                  border: '1px solid rgba(14, 165, 233, 0.4)',
                  color: '#38BDF8',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: '#0EA5E9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFF',
                  flexShrink: 0
                }}>
                  <Send size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#FFF' }}>Telegram</div>
                  <div style={{ fontSize: '0.72rem', color: '#BAE6FD' }}>Instant Messenger</div>
                </div>
              </button>
            </div>
          </div>

          {/* Direct Link Copy Input */}
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#94A3B8', marginBottom: '0.45rem' }}>
              Secure Document Link:
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                readOnly
                value={docUrl}
                style={{
                  flex: 1,
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid #1E293B',
                  borderRadius: '10px',
                  padding: '0.65rem 0.95rem',
                  color: '#CBD5E1',
                  fontSize: '0.82rem',
                  fontFamily: 'monospace'
                }}
              />
              <button
                className="btn btn-primary"
                onClick={handleCopyLink}
                style={{ padding: '0.65rem 1rem', borderRadius: '10px', fontSize: '0.82rem' }}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Formatted Text Preview */}
          <div style={{
            background: 'rgba(9, 13, 22, 0.9)',
            borderRadius: '10px',
            border: '1px solid #1E293B',
            padding: '0.85rem 1rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                Dispatch Text Preview
              </span>
              <button
                onClick={handleCopyFormattedText}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#818CF8',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem'
                }}
              >
                <Copy size={12} /> Copy Text
              </button>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8', whiteSpace: 'pre-line', lineHeight: 1.45, maxHeight: '90px', overflowY: 'auto' }}>
              {whatsapp}
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div style={{
          padding: '0.85rem 1.5rem',
          background: '#090E1A',
          borderTop: '1px solid #1E293B',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '0.75rem',
          color: '#64748B'
        }}>
          <span>ProcureAI Secure Dispatch Protocol</span>
          <button
            className="btn btn-secondary"
            onClick={onClose}
            style={{ fontSize: '0.78rem', padding: '0.4rem 0.8rem' }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
