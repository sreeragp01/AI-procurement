import React, { useState, useEffect } from 'react';
import { procurementAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { CheckCircle2, PlusCircle } from 'lucide-react';

export const GoodsReceipts = () => {
  const toast = useToast();
  const [grns, setGrns] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [grnForm, setGrnForm] = useState({
    purchase_order: '',
    inspection_status: 'PASSED',
    item_name: 'Procured Equipment',
    qty_ordered: 10,
    qty_received: 10,
    qty_accepted: 10,
    notes: '100% quality inspection passed'
  });

  useEffect(() => {
    fetchGRNs();
  }, []);

  const fetchGRNs = async () => {
    try {
      setLoading(true);
      const [res, poRes] = await Promise.all([
        procurementAPI.getGoodsReceipts().catch(() => ({ data: [] })),
        procurementAPI.getPurchaseOrders().catch(() => ({ data: [] }))
      ]);
      const gList = Array.isArray(res?.data) ? res.data : (res?.data?.results || []);
      const pList = Array.isArray(poRes?.data) ? poRes.data : (poRes?.data?.results || []);
      setGrns(gList);
      setOrders(pList);
      if (pList.length > 0) {
        setGrnForm((prev) => ({ ...prev, purchase_order: prev.purchase_order || pList[0].id }));
      }
    } catch (err) {
      console.error("Error fetching GRNs:", err);
      setGrns([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGRN = async (e) => {
    e.preventDefault();
    try {
      await procurementAPI.createGoodsReceipt({
        purchase_order: grnForm.purchase_order,
        inspection_status: grnForm.inspection_status,
        received_items: [{
          item_name: grnForm.item_name,
          qty_ordered: Number(grnForm.qty_ordered),
          qty_received: Number(grnForm.qty_received),
          qty_accepted: Number(grnForm.qty_accepted),
          notes: grnForm.notes
        }]
      });
      toast?.success?.('Goods Receipt Note recorded successfully', 'GRN Created');
      setShowModal(false);
      await fetchGRNs();
    } catch (err) {
      toast?.error?.(err?.data ? JSON.stringify(err.data) : err.message, 'GRN Error');
    }
  };

  return (
    <div className="page-body">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <span className="badge badge-emerald">Warehouse & Receiving</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>Goods Receipt Notes (GRN)</span>
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-main)' }}>Goods Receipt & Quality Inspection</h1>
        </div>

        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <PlusCircle size={16} /> Record Warehouse Receiving (GRN)
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {(grns || []).map((grn) => (
          <div key={grn.id} className="glass-panel" style={{ padding: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#FFF' }}>{grn.grn_number}</h3>
                  <span className="badge badge-indigo">PO: {grn.po_number}</span>
                  <span className={`badge ${grn.inspection_status === 'PASSED' ? 'badge-emerald' : 'badge-rose'}`}>
                    <CheckCircle2 size={14} /> {grn.inspection_status}
                  </span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  Received Date: <strong>{grn.received_date}</strong> • Inspected By: <strong>{grn.received_by_name}</strong>
                </div>
              </div>
            </div>

            {grn.received_items && grn.received_items.length > 0 && (
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Item Description</th>
                    <th>Ordered Qty</th>
                    <th>Received Qty</th>
                    <th>Accepted Qty</th>
                    <th>Inspection Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {grn.received_items.map((item, idx) => (
                    <tr key={idx}>
                      <td><strong>{item.item_name}</strong></td>
                      <td>{item.qty_ordered ?? item.quantity} Units</td>
                      <td style={{ color: '#2563EB', fontWeight: 700 }}>{item.qty_received ?? item.quantity} Units</td>
                      <td style={{ color: '#10B981', fontWeight: 700 }}>{item.qty_accepted ?? item.passed_units ?? item.quantity} Units</td>
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{item.notes || item.remarks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ))}
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-panel" style={{ width: '480px', padding: '2rem', background: '#0F172A', border: '1px solid var(--border-glow)' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF', marginBottom: '1.25rem' }}>Record Goods Receipt (GRN)</h2>
            <form onSubmit={handleCreateGRN}>
              <div className="form-group">
                <label className="form-label">Purchase Order</label>
                <select value={grnForm.purchase_order} onChange={(e) => setGrnForm({...grnForm, purchase_order: e.target.value})} className="form-select" required>
                  {orders.map((po) => (
                    <option key={po.id} value={po.id}>{po.po_number} — {po.vendor_details?.company_name || 'Vendor'}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Inspection Status</label>
                <select value={grnForm.inspection_status} onChange={(e) => setGrnForm({...grnForm, inspection_status: e.target.value})} className="form-select">
                  <option value="PASSED">Passed Quality Inspection</option>
                  <option value="PARTIAL_REJECT">Partial Rejection</option>
                  <option value="FAILED">Failed Inspection</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Item Description</label>
                <input type="text" required value={grnForm.item_name} onChange={(e) => setGrnForm({...grnForm, item_name: e.target.value})} className="form-input" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                <div className="form-group">
                  <label className="form-label">Ordered</label>
                  <input type="number" required value={grnForm.qty_ordered} onChange={(e) => setGrnForm({...grnForm, qty_ordered: e.target.value})} className="form-input" />
                </div>
                <div className="form-group">
                  <label className="form-label">Received</label>
                  <input type="number" required value={grnForm.qty_received} onChange={(e) => setGrnForm({...grnForm, qty_received: e.target.value})} className="form-input" />
                </div>
                <div className="form-group">
                  <label className="form-label">Accepted</label>
                  <input type="number" required value={grnForm.qty_accepted} onChange={(e) => setGrnForm({...grnForm, qty_accepted: e.target.value})} className="form-input" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save GRN</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
