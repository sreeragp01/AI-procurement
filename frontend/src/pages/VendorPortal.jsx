import React, { useState, useEffect } from 'react';
import { vendorsAPI, procurementAPI, quotationsAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Building2, Send, FileText } from 'lucide-react';

export const VendorPortal = () => {
  const toast = useToast();
  const [openRfqs, setOpenRfqs] = useState([]);
  const [vendors, setVendors] = useState([]);

  const [quoteForm, setQuoteForm] = useState({
    rfq_id: "",
    vendor_id: "",
    total_price: 3600000,
    currency: "INR",
    delivery_days: 5,
    warranty_months: 24,
    payment_terms: "20% Advance, 80% Net 30 days post inspection",
    notes: "Includes 24/7 onsite SLA support."
  });

  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const loadPortalData = async () => {
      try {
        const [rfqRes, vRes] = await Promise.all([
          procurementAPI.getRFQs().catch(() => ({ data: [] })),
          vendorsAPI.getVendors().catch(() => ({ data: [] }))
        ]);
        const rList = Array.isArray(rfqRes?.data) ? rfqRes.data : (rfqRes?.data?.results || []);
        const vList = Array.isArray(vRes?.data) ? vRes.data : (vRes?.data?.results || []);
        const mappedRfqs = rList.map((r) => ({
          id: r.id,
          rfq_number: r.rfq_number,
          title: r.purchase_request_details?.title || 'Open Procurement Tender',
          category_name: r.purchase_request_details?.category_details?.name || 'General',
          deadline: r.submission_deadline ? new Date(r.submission_deadline).toLocaleDateString() : 'Open',
          status: r.status
        }));
        setOpenRfqs(mappedRfqs);
        setVendors(vList);
        setQuoteForm((prev) => ({
          ...prev,
          rfq_id: prev.rfq_id || mappedRfqs[0]?.id || '',
          vendor_id: prev.vendor_id || vList[0]?.id || ''
        }));
      } catch (err) {
        console.error('Failed loading vendor portal data:', err);
      }
    };
    loadPortalData();
  }, []);

  const handleSubmitQuote = async (e) => {
    e.preventDefault();
    if (!quoteForm.rfq_id || !quoteForm.vendor_id) {
      toast?.error?.('Please select both an RFQ and a Vendor.', 'Selection Required');
      return;
    }
    setSubmitted(true);
    try {
      await quotationsAPI.createQuotation({
        rfq: quoteForm.rfq_id,
        vendor: quoteForm.vendor_id,
        total_price: quoteForm.total_price,
        currency: quoteForm.currency,
        delivery_days: quoteForm.delivery_days,
        warranty_months: quoteForm.warranty_months,
        payment_terms: quoteForm.payment_terms,
        raw_text: quoteForm.notes
      });
      const rfqObj = openRfqs.find((r) => r.id === quoteForm.rfq_id);
      toast?.success?.(`Quotation submitted successfully for ${rfqObj?.rfq_number || 'RFQ'}!`, 'Bid Received');
    } catch (err) {
      toast?.error?.(err?.data ? JSON.stringify(err.data) : err.message, 'Submission Failed');
    } finally {
      setSubmitted(false);
    }
  };

  const activeVendor = vendors.find((v) => v.id === quoteForm.vendor_id) || vendors[0];

  return (
    <div className="page-body">
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <span className="badge badge-indigo">Version 4.0 Active</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>Supplier Self-Service Portal</span>
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#FFF' }}>Vendor Bid Submission & Self-Service Portal</h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.6rem 1rem', background: '#0F172A', border: '1px solid #1E293B', borderRadius: '8px' }}>
          <Building2 size={20} color="#818CF8" />
          <div>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#FFF' }}>Logged Supplier: {activeVendor?.company_name || 'Supplier Portal'}</div>
            <div style={{ fontSize: '0.72rem', color: '#34D399', fontWeight: 600 }}>⭐ Verified Supplier (Rating: {activeVendor?.rating || '4.8'}/5)</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
        {/* Open RFQ Invitations */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#FFF', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText size={18} color="#818CF8" /> Open RFQ Invitations Dispatched to You
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {openRfqs.map((rfq) => (
              <div key={rfq.id} style={{ padding: '1rem', background: '#0F172A', border: '1px solid #1E293B', borderRadius: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <strong style={{ fontSize: '1rem', color: '#818CF8' }}>{rfq.rfq_number}</strong>
                  <span className="badge badge-emerald">Bidding Open</span>
                </div>

                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#FFF', marginBottom: '0.4rem' }}>
                  {rfq.title}
                </div>

                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Category: <strong style={{ color: '#FFF' }}>{rfq.category_name}</strong></span>
                  <span>Submission Deadline: <strong>{rfq.deadline}</strong></span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Submit Commercial Quotation Form */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#FFF', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Send size={18} color="#10B981" /> Submit Commercial Quotation
          </h2>

          <form onSubmit={handleSubmitQuote}>
            <div className="form-group">
              <label className="form-label">Target RFQ Number</label>
              <select 
                value={quoteForm.rfq_id} 
                onChange={(e) => setQuoteForm({...quoteForm, rfq_id: e.target.value})}
                className="form-select"
                required
              >
                {openRfqs.map((r) => (
                  <option key={r.id} value={r.id}>{r.rfq_number} — {r.title}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Submitting Vendor</label>
              <select
                value={quoteForm.vendor_id}
                onChange={(e) => setQuoteForm({...quoteForm, vendor_id: e.target.value})}
                className="form-select"
                required
              >
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>{v.company_name}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
              <div className="form-group">
                <label className="form-label">Total Quoted Amount</label>
                <input 
                  type="number" 
                  required 
                  value={quoteForm.total_price} 
                  onChange={(e) => setQuoteForm({...quoteForm, total_price: parseFloat(e.target.value) || 0})}
                  className="form-input" 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Currency</label>
                <select 
                  value={quoteForm.currency} 
                  onChange={(e) => setQuoteForm({...quoteForm, currency: e.target.value})}
                  className="form-select"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="AED">AED (د.إ)</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group">
                <label className="form-label">Delivery Lead Time (Days)</label>
                <input 
                  type="number" 
                  required 
                  value={quoteForm.delivery_days} 
                  onChange={(e) => setQuoteForm({...quoteForm, delivery_days: parseInt(e.target.value) || 1})}
                  className="form-input" 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Warranty (Months)</label>
                <input 
                  type="number" 
                  required 
                  value={quoteForm.warranty_months} 
                  onChange={(e) => setQuoteForm({...quoteForm, warranty_months: parseInt(e.target.value) || 0})}
                  className="form-input" 
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Commercial Payment Terms</label>
              <input 
                type="text" 
                required 
                value={quoteForm.payment_terms} 
                onChange={(e) => setQuoteForm({...quoteForm, payment_terms: e.target.value})}
                className="form-input" 
              />
            </div>

            <button type="submit" className="btn btn-emerald" style={{ width: '100%', marginTop: '0.5rem' }} disabled={submitted}>
              <Send size={16} /> {submitted ? 'Submitting Quote...' : 'Transmit Quotation to Buyer'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
