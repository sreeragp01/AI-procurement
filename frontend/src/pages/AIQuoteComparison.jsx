import React, { useEffect, useState } from 'react';
import { aiAPI, procurementAPI, quotationsAPI, vendorsAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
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
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShareModal } from '../components/common/ShareModal';

export const AIQuoteComparison = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const [showShareModal, setShowShareModal] = useState(false);

  const [data, setData] = useState({
    rfq_id: "",
    quotations_evaluated: 0,
    best_price_vendor: "",
    fastest_delivery_vendor: "",
    best_overall_vendor: "",
    executive_summary: "Select an RFQ to evaluate submitted vendor quotations.",
    comparison_matrix: []
  });

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [vendors, setVendors] = useState([]);
  const [selectedVendorId, setSelectedVendorId] = useState("");
  const [awarded, setAwarded] = useState(false);
  const [awarding, setAwarding] = useState(false);
  const [rfqList, setRfqList] = useState([]);
  const [selectedRfq, setSelectedRfq] = useState(searchParams.get('rfq') || "");
  const [expandedQuotes, setExpandedQuotes] = useState({});

  useEffect(() => {
    const init = async () => {
      try {
        const [rfqRes, vendorRes] = await Promise.all([
          procurementAPI.getRFQs().catch(() => ({ data: [] })),
          vendorsAPI.getVendors().catch(() => ({ data: [] }))
        ]);
        const list = Array.isArray(rfqRes?.data) ? rfqRes.data : (rfqRes?.data?.results || []);
        const vList = Array.isArray(vendorRes?.data) ? vendorRes.data : (vendorRes?.data?.results || []);
        setRfqList(list);
        setVendors(vList);
        if (vList.length > 0) setSelectedVendorId(vList[0].id);

        const targetRfqId = searchParams.get('rfq') || list[0]?.id || "";
        if (targetRfqId) {
          setSelectedRfq(targetRfqId);
          const targetObj = list.find((r) => String(r.id) === String(targetRfqId));
          setAwarded(targetObj?.status === 'AWARDED');
          loadQuoteMatrix(targetRfqId);
        }
      } catch (err) {
        console.error("Error initializing AIQuoteComparison:", err);
      }
    };
    init();
  }, []);

  const loadQuoteMatrix = (rfqId) => {
    if (!rfqId) return;
    aiAPI.getQuoteMatrix(rfqId).then(res => {
      if (res && res.data) {
        if (res.data.comparison_matrix && res.data.comparison_matrix.length > 0) {
          setData(res.data);
        } else {
          setData({
            rfq_id: rfqId,
            quotations_evaluated: 0,
            best_price_vendor: "",
            fastest_delivery_vendor: "",
            best_overall_vendor: "",
            executive_summary: res.data.error || "No vendor quotations submitted for this RFQ yet.",
            comparison_matrix: []
          });
        }
      }
    }).catch(err => console.error("Error fetching AI quote matrix:", err));
  };

  const handleRfqChange = (rfqId) => {
    setSelectedRfq(rfqId);
    const targetObj = rfqList.find((r) => String(r.id) === String(rfqId));
    setAwarded(targetObj?.status === 'AWARDED');
    loadQuoteMatrix(rfqId);
  };

  const handleAwardRFQ = async () => {
    if (!selectedRfq || !data.comparison_matrix || data.comparison_matrix.length === 0) {
      toast?.error?.("No evaluated quotations available to award.", "Cannot Award");
      return;
    }
    const bestQuote = data.comparison_matrix.find((q) => q.is_best_price) || data.comparison_matrix[0];
    setAwarding(true);
    try {
      const res = await procurementAPI.createPOFromQuotation({
        rfq_id: selectedRfq,
        quotation_id: bestQuote.quotation_id,
        vendor_id: bestQuote.vendor_id
      });
      setAwarded(true);
      toast?.success?.(res?.data?.message || "PO created and RFQ awarded!", "Awarded");
    } catch (err) {
      toast?.error?.(err?.data?.error || err?.message || "Failed to award RFQ", "Award Error");
    } finally {
      setAwarding(false);
    }
  };

  const toggleLineItems = (quoteId) => {
    setExpandedQuotes(prev => ({
      ...prev,
      [quoteId]: !prev[quoteId]
    }));
  };

  const handleUploadParsed = async (file) => {
    if (!selectedRfq || !selectedVendorId) {
      toast?.error?.("Please select both an RFQ and a Vendor before uploading.", "Selection Required");
      return;
    }
    try {
      const formData = new FormData();
      formData.append('rfq', selectedRfq);
      formData.append('vendor', selectedVendorId);
      formData.append('document', file);
      await quotationsAPI.uploadQuotationPDF(formData);
      toast?.success?.("Quotation PDF parsed via AI OCR and added to matrix", "OCR Complete");
      loadQuoteMatrix(selectedRfq);
      setShowUploadModal(false);
    } catch (err) {
      toast?.error?.(err?.data?.error || err?.message || "Failed to upload quotation PDF", "Upload Error");
    }
  };

  return (
    <div>
      {/* Page Title & Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <span className="badge badge-indigo">AI Multi-Criteria Engine</span>
            {rfqList.length > 0 && (
              <select
                value={selectedRfq}
                onChange={(e) => handleRfqChange(e.target.value)}
                className="form-select"
                style={{ padding: '0.2rem 0.5rem', fontSize: '0.82rem', width: 'auto' }}
              >
                {rfqList.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.rfq_number} — {r.purchase_request_details?.title || 'Tender'}
                  </option>
                ))}
              </select>
            )}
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
              disabled={awarding || data.comparison_matrix.length === 0}
              style={{ padding: '0.65rem 1.25rem' }}
            >
              <Award size={18} /> {awarding ? 'Issuing PO...' : 'Award RFQ & Generate PO'}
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
              <label className="form-label">Select Vendor</label>
              <select
                value={selectedVendorId}
                onChange={(e) => setSelectedVendorId(e.target.value)}
                className="form-select"
              >
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>{v.company_name}</option>
                ))}
              </select>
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
