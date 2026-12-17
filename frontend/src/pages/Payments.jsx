import React, { useState, useEffect } from 'react';
import { procurementAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { CheckCircle2, PlusCircle } from 'lucide-react';

export const Payments = () => {
  const toast = useToast();
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [payForm, setPayForm] = useState({
    invoice: '',
    amount_paid: 0,
    payment_method: 'BANK_TRANSFER',
    transaction_reference: ''
  });

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const [res, invRes] = await Promise.all([
        procurementAPI.getPayments().catch(() => ({ data: [] })),
        procurementAPI.getInvoices().catch(() => ({ data: [] }))
      ]);
      const pList = Array.isArray(res?.data) ? res.data : (res?.data?.results || []);
      const iList = Array.isArray(invRes?.data) ? invRes.data : (invRes?.data?.results || []);
      setPayments(pList);
      setInvoices(iList);
      if (iList.length > 0) {
        setPayForm((prev) => ({
          ...prev,
          invoice: prev.invoice || iList[0].id,
          amount_paid: prev.amount_paid || parseFloat(iList[0].invoice_amount || 0),
          transaction_reference: prev.transaction_reference || `TXN-${Date.now().toString().slice(-8)}`
        }));
      }
    } catch (err) {
      console.error("Error fetching payments:", err);
      setPayments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePayment = async (e) => {
    e.preventDefault();
    try {
      await procurementAPI.createPayment(payForm);
      toast?.success?.('Vendor payment settled successfully', 'Payment Cleared');
      setShowModal(false);
      await fetchPayments();
    } catch (err) {
      toast?.error?.(err?.data?.error || err?.message || 'Payment settlement failed', 'Payment Error');
    }
  };

  return (
    <div className="page-body">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <span className="badge badge-emerald">Financial Settlement</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>Disbursement Logs</span>
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)' }}>Payment Disbursements</h1>
        </div>

        <button className="btn btn-emerald" onClick={() => setShowModal(true)}>
          <PlusCircle size={16} /> Process Vendor Payment
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <table className="custom-table">
          <thead>
            <tr>
              <th>Payment Voucher</th>
              <th>Invoice Reference</th>
              <th>Amount Paid</th>
              <th>Payment Method</th>
              <th>Transaction Ref</th>
              <th>Status</th>
              <th>Date Cleared</th>
            </tr>
          </thead>
          <tbody>
            {(payments || []).map((p) => (
              <tr key={p.id}>
                <td><strong>{p.payment_number}</strong></td>
                <td><span className="badge badge-indigo">{p.invoice_number}</span></td>
                <td style={{ fontWeight: 800, color: '#10B981', fontSize: '1rem' }}>₹{parseFloat(p.amount_paid || 0).toLocaleString()}</td>
                <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{p.payment_method}</td>
                <td style={{ fontSize: '0.82rem', fontFamily: 'monospace', color: '#818CF8' }}>{p.transaction_reference || 'N/A'}</td>
                <td>
                  <span className={`badge ${p.status === 'COMPLETED' ? 'badge-emerald' : 'badge-amber'}`}>
                    <CheckCircle2 size={14} /> {p.status}
                  </span>
                </td>
                <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{p.payment_date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-panel" style={{ width: '480px', padding: '2rem', background: '#0F172A', border: '1px solid var(--border-glow)' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF', marginBottom: '1.25rem' }}>Process Vendor Payment</h2>
            <form onSubmit={handleCreatePayment}>
              <div className="form-group">
                <label className="form-label">Matched Invoice</label>
                <select
                  value={payForm.invoice}
                  onChange={(e) => {
                    const inv = invoices.find((i) => String(i.id) === String(e.target.value));
                    setPayForm({
                      ...payForm,
                      invoice: e.target.value,
                      amount_paid: parseFloat(inv?.invoice_amount || 0)
                    });
                  }}
                  className="form-select"
                  required
                >
                  {invoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>{inv.invoice_number} — ₹{parseFloat(inv.invoice_amount || 0).toLocaleString()}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount Paid (₹)</label>
                <input type="number" required value={payForm.amount_paid} onChange={(e) => setPayForm({...payForm, amount_paid: e.target.value})} className="form-input" />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <select value={payForm.payment_method} onChange={(e) => setPayForm({...payForm, payment_method: e.target.value})} className="form-select">
                  <option value="BANK_TRANSFER">NEFT / RTGS Bank Transfer</option>
                  <option value="ACH">ACH Direct Deposit</option>
                  <option value="WIRE">Wire Transfer</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Transaction Reference</label>
                <input type="text" required value={payForm.transaction_reference} onChange={(e) => setPayForm({...payForm, transaction_reference: e.target.value})} className="form-input" />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-emerald">Authorize Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
