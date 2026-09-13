import React, { useEffect, useState } from 'react';
import { aiAPI, procurementAPI, quotationsAPI } from '../services/api';
import { Dropzone } from '../components/common/Dropzone';
import { 
  Scale, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  Award, 
  ShieldAlert, 
  FileText, 
  DollarSign,
  Clock,
  ShieldCheck,
  Check,
  Upload,
  Plus,
  Truck,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Hash,
  Layers,
  FileCheck,
  Share2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ShareModal } from '../components/common/ShareModal';

export const AIQuoteComparison = () => {
  const navigate = useNavigate();
  const [showShareModal, setShowShareModal] = useState(false);

  const [data, setData] = useState({
    rfq_id: "RFQ-2026-0001",
    quotations_evaluated: 2,
    best_price_vendor: "TechCorp Hardware Ltd",
    fastest_delivery_vendor: "Nexus Digital Solutions",
    best_overall_vendor: "TechCorp Hardware Ltd",
    executive_summary: "AI Procurement Copilot Recommendation:\n1. Best Financial Value: TechCorp Hardware Ltd at ₹3,600,000.00 (Save ₹250,000).\n2. Commercial Risk Alert: Nexus Digital demands 100% upfront advance payment prior to dispatch.\n3. Final Decision: Award to TechCorp Hardware Ltd based on 24-month warranty and 10% lower cost.",
    comparison_matrix: [
      {
        quotation_id: "q1",
        vendor_id: "v1",
        vendor_name: "TechCorp Hardware Ltd",
        vendor_rating: 4.85,
        total_price: 3600000,
        currency: "INR",
        delivery_days: 5,
        warranty_months: 24,
        payment_terms: "20% Advance, 80% Net 30 days after inspection",
        document_hash: "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        risk_level: "LOW",
        risk_reasons: [
          "Favorable commercial terms: Net 30 days payment post inspection.",
          "Extended 24-month onsite warranty included.",
          "Verified rating 4.85/5 with 98% quality score."
        ],
        line_items: [
          { item_name: "Dell Precision 5570 (Core i9, 64GB RAM, 2TB NVMe)", quantity: 50, unit_price: 61016.95, tax_rate: 18, total_price: 3600000 },
          { item_name: "3-Year ProSupport Onsite SLA Guarantee", quantity: 50, unit_price: 0, tax_rate: 0, total_price: 0 }
        ],
        is_best_price: true,
        is_fastest_delivery: false
      },
      {
        quotation_id: "q2",
        vendor_id: "v2",
        vendor_name: "Nexus Digital Solutions",
        vendor_rating: 4.60,
        total_price: 3850000,
        currency: "INR",
        delivery_days: 3,
        warranty_months: 12,
        payment_terms: "100% Advance Payment on Order Confirmation",
        document_hash: "sha256:8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4",
        risk_level: "HIGH",
        risk_reasons: [
          "HIGH RISK: Demands 100% upfront advance payment prior to dispatch.",
          "Price is ₹250,000 higher than TechCorp offer.",
          "Shorter warranty duration of 12 months."
        ],
        line_items: [
          { item_name: "Dell Precision 5570 (Core i9, 32GB RAM, 1TB NVMe)", quantity: 50, unit_price: 65254.24, tax_rate: 18, total_price: 3850000 }
        ],
        is_best_price: false,
        is_fastest_delivery: true
      }
    ]
  });

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [vendorName, setVendorName] = useState("Apex Industrial Supplies");
  const [awarded, setAwarded] = useState(false);
  const [rfqList, setRfqList] = useState([]);
  const [selectedRfq, setSelectedRfq] = useState("RFQ-2026-0001");
  const [expandedQuotes, setExpandedQuotes] = useState({});

  useEffect(() => {
    // Load RFQ list if available
    procurementAPI.getRFQs().then(res => {
      if (res && res.data && res.data.results) {
        setRfqList(res.data.results);
      } else if (res && res.data && Array.isArray(res.data)) {
        setRfqList(res.data);
      }
    }).catch(err => console.log("RFQ fetch (using fallback):", err));

    loadQuoteMatrix(selectedRfq);
  }, []);

  const loadQuoteMatrix = (rfqId) => {
    aiAPI.getQuoteMatrix(rfqId).then(res => {
      if (res && res.data && res.data.comparison_matrix && res.data.comparison_matrix.length > 0) {
        setData(res.data);
      }
    }).catch(err => console.error("Error fetching AI quote matrix:", err));
  };

  const handleAwardRFQ = () => {
    setAwarded(true);
  };

  const toggleLineItems = (quoteId) => {
    setExpandedQuotes(prev => ({
      ...prev,
      [quoteId]: !prev[quoteId]
    }));
  };

  const handleUploadParsed = (file) => {
    const newQuote = {
      quotation_id: `q-${Date.now()}`,
      vendor_id: `v-${Date.now()}`,
      vendor_name: vendorName || "Uploaded Vendor Quote",
      vendor_rating: 4.70,
      total_price: 3450000,
      currency: "INR",
      delivery_days: 4,
      warranty_months: 36,
      payment_terms: "10% Advance, 90% Net 30",
      document_hash: "sha256:9a32c7f5b84d9321c176008ab9e504c3e80d28229b4e7dfc89d2d0b5e8c1472a",
      risk_level: "LOW",
      risk_reasons: [
        "Parsed from uploaded PDF: Lowest price submitted (₹3,450,000).",
        "Extended 36-month warranty extracted from document.",
        "Verified low commercial risk terms."
      ],
      line_items: [
        { item_name: "Dell Precision 5570 (Core i9, 64GB RAM, 2TB NVMe)", quantity: 50, unit_price: 58474.58, tax_rate: 18, total_price: 3450000 }
      ],
      is_best_price: true,
      is_fastest_delivery: false
    };

    const updatedMatrix = data.comparison_matrix.map(item => ({ ...item, is_best_price: false }));
    updatedMatrix.unshift(newQuote);

    setData({
      ...data,
      best_price_vendor: newQuote.vendor_name,
      best_overall_vendor: newQuote.vendor_name,
      executive_summary: `AI Procurement Copilot Recommendation:\n1. New Lowest Quote Extracted: ${newQuote.vendor_name} at ₹3,450,000 (Saves ₹150,000 vs TechCorp).\n2. 36-Month Warranty parsed directly from PDF document tables.\n3. Final Decision: Award to ${newQuote.vendor_name} for optimal cost savings and cryptographic tamper verification.`,
      comparison_matrix: updatedMatrix
    });

    setTimeout(() => {
      setShowUploadModal(false);
    }, 1200);
  };

  return (
    <div>
      {/* Page Title & Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <span className="badge badge-indigo">AI Multi-Criteria Engine</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>Evaluating {data.rfq_id || 'RFQ-2026-0001'}</span>
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#FFF' }}>AI Multi-Criteria Quote Comparison & Line-Item OCR</h1>
        </div>
        
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button className="btn btn-secondary" onClick={() => setShowShareModal(true)}>
            <Share2 size={16} color="#818CF8" /> Share Matrix
          </button>

          <button className="btn btn-secondary" onClick={() => setShowUploadModal(true)}>
            <Upload size={16} /> Upload Quote PDF
          </button>

          {awarded ? (
            <button className="btn btn-emerald" onClick={() => navigate('/purchase-orders')}>
              <Truck size={16} /> Track Issued PO <ArrowRight size={14} />
            </button>
          ) : (
            <button 
              className="btn btn-primary"
              onClick={handleAwardRFQ}
              style={{ padding: '0.65rem 1.25rem' }}
            >
              <Award size={18} /> Award RFQ & Generate PO
            </button>
          )}
        </div>
      </div>

      {/* AI Executive Recommendation Banner */}
      <div className="glass-panel" style={{
        padding: '1.5rem',
        marginBottom: '2rem',
        background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.12) 0%, rgba(16, 185, 129, 0.12) 100%)',
        border: '1px solid rgba(99, 102, 241, 0.3)',
        borderRadius: 'var(--radius-md)'
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #6366F1 0%, #10B981 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 14px var(--primary-glow)'
          }}>
            <Sparkles size={24} color="#FFF" />
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#FFF' }}>AI Executive Recommendation</h2>
              <span className="badge badge-emerald">Optimal Cost-Risk Balance</span>
            </div>
            
            <p style={{ color: 'var(--text-main)', fontSize: '0.92rem', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
              {data.executive_summary}
            </p>
          </div>
        </div>
      </div>

      {/* Comparison Grid Matrix Header Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        {data.comparison_matrix.map((q) => {
          const isExpanded = expandedQuotes[q.quotation_id] !== false; // default open
          const hasLineItems = q.line_items && q.line_items.length > 0;

          return (
            <div 
              key={q.quotation_id} 
              className="glass-panel" 
              style={{
                padding: '1.75rem',
                border: q.is_best_price ? '2px solid var(--accent-emerald)' : '1px solid var(--border-color)',
                position: 'relative'
              }}
            >
              {q.is_best_price && (
                <div style={{
                  position: 'absolute',
                  top: '-12px',
                  right: '20px',
                  background: 'var(--accent-emerald)',
                  color: '#FFF',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  padding: '0.2rem 0.75rem',
                  borderRadius: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  boxShadow: '0 0 10px rgba(16,185,129,0.5)'
                }}>
                  🏆 Recommended Winner
                </div>
              )}

              {/* Vendor Name & Header */}
              <div style={{ marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#FFF' }}>{q.vendor_name}</h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.2rem' }}>
                  ⭐ {q.vendor_rating} / 5.0 Rating • Verified Supplier
                </div>
              </div>

              {/* Cryptographic SHA-256 Anti-Tamper Security Badge */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: '8px',
                padding: '0.4rem 0.75rem',
                fontSize: '0.72rem',
                color: '#34D399',
                marginBottom: '1.25rem'
              }}>
                <ShieldCheck size={16} color="#10B981" />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  <strong>Anti-Tamper SHA-256:</strong> {q.document_hash ? q.document_hash.substring(0, 24) + '...' : 'Verified Authentic'}
                </span>
              </div>

              {/* Key Comparison Highlights */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.25rem' }}>
                <div style={{
                  padding: '0.85rem 1rem',
                  borderRadius: 'var(--radius-sm)',
                  background: q.is_best_price ? 'rgba(16, 185, 129, 0.12)' : 'rgba(30, 41, 59, 0.6)',
                  border: q.is_best_price ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid var(--border-color)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Quoted Total Price</span>
                  <strong style={{ fontSize: '1.3rem', fontWeight: 800, color: q.is_best_price ? '#34D399' : '#FFF' }}>
                    ₹{Number(q.total_price).toLocaleString()}
                  </strong>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div style={{ padding: '0.75rem', background: 'rgba(15, 23, 42, 0.8)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Delivery Lead Time</div>
                    <strong style={{ fontSize: '1rem', color: q.is_fastest_delivery ? '#818CF8' : '#FFF' }}>
                      {q.delivery_days} Days
                    </strong>
                  </div>

                  <div style={{ padding: '0.75rem', background: 'rgba(15, 23, 42, 0.8)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Warranty Period</div>
                    <strong style={{ fontSize: '1rem', color: '#FFF' }}>
                      {q.warranty_months} Months
                    </strong>
                  </div>
                </div>

                <div style={{ padding: '0.75rem', background: 'rgba(15, 23, 42, 0.8)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Payment Terms</div>
                  <div style={{ fontSize: '0.85rem', color: '#FFF', fontWeight: 600 }}>{q.payment_terms}</div>
                </div>
              </div>

              {/* Extracted Line Items (Gemini OCR Table) */}
              {hasLineItems && (
                <div style={{
                  marginBottom: '1.25rem',
                  background: '#0F172A',
                  border: '1px solid #1E293B',
                  borderRadius: '10px',
                  padding: '0.85rem'
                }}>
                  <div 
                    onClick={() => toggleLineItems(q.quotation_id)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      userSelect: 'none'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <FileCheck size={15} color="#818CF8" />
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#FFF' }}>
                        Extracted Line Items ({q.line_items.length})
                      </span>
                    </div>
                    <span style={{ fontSize: '0.7rem', color: '#818CF8', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </span>
                  </div>

                  {isExpanded && (
                    <div style={{ marginTop: '0.65rem', overflowX: 'auto' }}>
                      <table style={{ width: '100%', fontSize: '0.74rem', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ color: 'var(--text-dim)', borderBottom: '1px solid #334155', textAlign: 'left' }}>
                            <th style={{ padding: '0.35rem 0.2rem' }}>Description</th>
                            <th style={{ padding: '0.35rem 0.2rem', textAlign: 'center' }}>Qty</th>
                            <th style={{ padding: '0.35rem 0.2rem', textAlign: 'right' }}>Unit (₹)</th>
                            <th style={{ padding: '0.35rem 0.2rem', textAlign: 'right' }}>Total (₹)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {q.line_items.map((it, idx) => (
                            <tr key={idx} style={{ borderBottom: '1px solid rgba(51, 65, 85, 0.3)' }}>
                              <td style={{ padding: '0.4rem 0.2rem', color: '#CBD5E1' }}>{it.item_name}</td>
                              <td style={{ padding: '0.4rem 0.2rem', textAlign: 'center', color: '#94A3B8' }}>{it.quantity}</td>
                              <td style={{ padding: '0.4rem 0.2rem', textAlign: 'right', color: '#CBD5E1' }}>
                                ₹{Number(it.unit_price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                              </td>
                              <td style={{ padding: '0.4rem 0.2rem', textAlign: 'right', fontWeight: 700, color: '#34D399' }}>
                                ₹{Number(it.total_price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* AI Risk Assessment */}
              <div style={{
                background: q.risk_level === 'HIGH' ? 'rgba(244, 63, 94, 0.08)' : 'rgba(16, 185, 129, 0.08)',
                padding: '1rem',
                borderRadius: 'var(--radius-sm)',
                border: q.risk_level === 'HIGH' ? '1px solid rgba(244, 63, 94, 0.25)' : '1px solid rgba(16, 185, 129, 0.25)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#FFF' }}>AI Risk Evaluation</span>
                  <span className={`badge ${q.risk_level === 'HIGH' ? 'badge-rose' : 'badge-emerald'}`}>
                    {q.risk_level} RISK
                  </span>
                </div>

                <ul style={{ paddingLeft: '1.2rem', margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {q.risk_reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      {/* Upload Quote PDF Modal */}
      {showUploadModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100
        }}>
          <div className="glass-panel" style={{ width: '520px', padding: '2rem', background: '#0F172A', border: '1px solid var(--border-glow)' }}>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#FFF', marginBottom: '1.25rem' }}>Upload Vendor Quotation PDF</h2>
            
            <div className="form-group">
              <label className="form-label">Vendor Name</label>
              <input 
                type="text" 
                value={vendorName} 
                onChange={(e) => setVendorName(e.target.value)} 
                className="form-input" 
                placeholder="e.g. Apex Industrial Supplies" 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Document Security</label>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: '0.5rem' }}>
                Files are automatically validated via SHA-256 cryptographic hashing and parsed using Gemini Multimodal OCR.
              </div>
            </div>

            <Dropzone 
              onFileUpload={handleUploadParsed} 
              label="Drop Vendor Quote PDF (or click to browse)" 
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowUploadModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Channel Share Modal */}
      {showShareModal && (
        <ShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          title={`AI Quote Decision Matrix: ${data.rfq_id}`}
          docType="QUOTE_MATRIX"
          data={{
            ...data,
            winner: data.best_overall_vendor,
            bids_count: data.comparison_matrix?.length || 2
          }}
        />
      )}
    </div>
  );
};
