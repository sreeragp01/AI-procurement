import React, { useState, useEffect } from 'react';
import { procurementAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { FileCheck, CheckCircle2, PlusCircle } from 'lucide-react';

export const Invoices = () => {
  const toast = useToast();
  const [invoices, setInvoices] = useState([]);
  const [orders, setOrders] = useState([]);
  const [grns, setGrns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [invForm, setInvForm] = useState({
    purchase_order: '',
    goods_receipt: '',
    vendor: '',
    invoice_amount: 0,
    tax_amount: 0,
    matching_status: 'MATCHED',
    due_date: '2027-01-30'
  });

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const [res, poRes, grnRes] = await Promise.all([
        procurementAPI.getInvoices().catch(() => ({ data: [] })),
        procurementAPI.getPurchaseOrders().catch(() => ({ data: [] })),
        procurementAPI.getGoodsReceipts().catch(() => ({ data: [] }))
      ]);
      const invList = Array.isArray(res?.data) ? res.data : (res?.data?.results || []);
      const poList = Array.isArray(poRes?.data) ? poRes.data : (poRes?.data?.results || []);
      const grnList = Array.isArray(grnRes?.data) ? grnRes.data : (grnRes?.data?.results || []);
      setInvoices(invList);
      setOrders(poList);
      setGrns(grnList);
      if (poList.length > 0) {
        const firstPo = poList[0];
        setInvForm((prev) => ({
          ...prev,
          purchase_order: prev.purchase_order || firstPo.id,
          vendor: prev.vendor || firstPo.selected_vendor,
          invoice_amount: prev.invoice_amount || parseFloat(firstPo.total_amount || 0),
          tax_amount: prev.tax_amount || Math.round(parseFloat(firstPo.total_amount || 0) * 0.18),
          goods_receipt: prev.goods_receipt || grnList.find((g) => String(g.purchase_order) === String(firstPo.id))?.id || ''
        }));
      }
    } catch (err) {
      console.error("Error fetching invoices:", err);
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        purchase_order: invForm.purchase_order,
        vendor: invForm.vendor,
        invoice_amount: invForm.invoice_amount,
        tax_amount: invForm.tax_amount,
        matching_status: invForm.matching_status,
        due_date: invForm.due_date
      };
      if (invForm.goods_receipt) payload.goods_receipt = invForm.goods_receipt;
      await procurementAPI.createInvoice(payload);
      toast?.success?.('Vendor invoice recorded and 3-way matched', 'Invoice Created');
      setShowModal(false);
      await fetchInvoices();
    } catch (err) {
      toast?.error?.(err?.data ? JSON.stringify(err.data) : err.message, 'Invoice Error');
    }
  };

  return (
    <div className="page-body">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <span className="badge badge-amber">Accounts Payable</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>3-Way Matching Engine</span>
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)' }}>Vendor Invoices & 3-Way Matching</h1>
        </div>

        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <PlusCircle size={16} /> Record Vendor Invoice
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '1.25rem', marginBottom: '2rem', background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(37, 99, 235, 0.08) 100%)', border: '1px solid rgba(245, 158, 11, 0.25)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <FileCheck size={28} color="#FBBF24" />
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#FFF' }}>3-Way Matching Compliance System Active</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              Automatically verifies line items and pricing across <strong>Purchase Order (PO)</strong> + <strong>Warehouse Goods Receipt (GRN)</strong> + <strong>Vendor Invoice</strong> before approving payments.
            </p>
          </div>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <table className="custom-table">
          <thead>
            <tr>
              <th>Invoice Number</th>
              <th>Vendor</th>
              <th>PO Reference</th>
              <th>Total Amount</th>
              <th>IGST Tax</th>
              <th>3-Way Match Status</th>
              <th>Payment Due Date</th>
            </tr>
          </thead>
          <tbody>
            {(invoices || []).map((inv) => (
              <tr key={inv.id}>
                <td><strong>{inv.invoice_number}</strong></td>
                <td>{inv.vendor_name}</td>
                <td><span className="badge badge-indigo">{inv.po_number}</span></td>
                <td style={{ fontWeight: 800, color: '#FFF' }}>₹{parseFloat(inv.invoice_amount || 0).toLocaleString()}</td>
                <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>₹{parseFloat(inv.tax_amount || 0).toLocaleString()}</td>
                <td>
                  <span className={`badge ${inv.matching_status === 'MATCHED' ? 'badge-emerald' : 'badge-rose'}`}>
                    <CheckCircle2 size={14} /> {inv.matching_status}
                  </span>
                </td>
                <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{inv.due_date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-panel" style={{ width: '480px', padding: '2rem', background: '#0F172A', border: '1px solid var(--border-glow)' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF', marginBottom: '1.25rem' }}>Record Vendor Invoice</h2>
            <form onSubmit={handleCreateInvoice}>
              <div className="form-group">
                <label className="form-label">Purchase Order</label>
                <select
                  value={invForm.purchase_order}
                  onChange={(e) => {
                    const po = orders.find((o) => String(o.id) === String(e.target.value));
                    const g = grns.find((gr) => String(gr.purchase_order) === String(e.target.value));
                    setInvForm({
                      ...invForm,
                      purchase_order: e.target.value,
                      vendor: po?.selected_vendor || invForm.vendor,
                      invoice_amount: parseFloat(po?.total_amount || 0),
                      tax_amount: Math.round(parseFloat(po?.total_amount || 0) * 0.18),
                      goods_receipt: g?.id || ''
                    });
                  }}
                  className="form-select"
                  required
                >
                  {orders.map((po) => (
                    <option key={po.id} value={po.id}>{po.po_number} — {po.vendor_details?.company_name || 'Vendor'}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Invoice Amount (₹)</label>
                  <input type="number" required value={invForm.invoice_amount} onChange={(e) => setInvForm({...invForm, invoice_amount: e.target.value})} className="form-input" />
                </div>
                <div className="form-group">
                  <label className="form-label">Tax Amount (₹)</label>
                  <input type="number" required value={invForm.tax_amount} onChange={(e) => setInvForm({...invForm, tax_amount: e.target.value})} className="form-input" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Due Date</label>
                <input type="date" required value={invForm.due_date} onChange={(e) => setInvForm({...invForm, due_date: e.target.value})} className="form-input" />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Invoice</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
