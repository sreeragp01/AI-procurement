import React, { useState } from 'react';
import { 
  ShoppingBag, Truck, CheckCircle, Clock, PackageCheck, AlertCircle, 
  ArrowRight, Printer, Check, Search, Filter, ShieldCheck, Download, Share2 
} from 'lucide-react';
import { POInvoiceModal } from '../components/common/POInvoiceModal';
import { ShareModal } from '../components/common/ShareModal';
import { useToast } from '../context/ToastContext';

export const PurchaseOrders = () => {
  const toast = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedPO, setSelectedPO] = useState(null);
  const [sharePO, setSharePO] = useState(null);

  const [orders, setOrders] = useState([
    {
      id: "po1",
      po_number: "PO-2026-0001",
      rfq_number: "RFQ-2026-0001",
      vendor_name: "TechCorp Hardware Ltd",
      total_amount: 3600000.00,
      delivery_date: "2026-08-20",
      status: "ISSUED", // ISSUED, ACKNOWLEDGED, IN_TRANSIT, DELIVERED, COMPLETED
      created_at: "2026-08-01"
    },
    {
      id: "po2",
      po_number: "PO-2026-0002",
      rfq_number: "RFQ-2026-0002",
      vendor_name: "Global Steel & Infra",
      total_amount: 850000.00,
      delivery_date: "2026-08-15",
      status: "IN_TRANSIT",
      created_at: "2026-07-28"
    },
    {
      id: "po3",
      po_number: "PO-2026-0003",
      rfq_number: "RFQ-2026-0003",
      vendor_name: "Nexus Digital Solutions",
      total_amount: 1450000.00,
      delivery_date: "2026-09-02",
      status: "ACKNOWLEDGED",
      created_at: "2026-08-10"
    }
  ]);

  const stages = [
    { key: "ISSUED", label: "Issued to Vendor" },
    { key: "ACKNOWLEDGED", label: "Vendor Confirmed" },
    { key: "IN_TRANSIT", label: "Shipped / In Transit" },
    { key: "DELIVERED", label: "Delivered & Inspected" },
    { key: "COMPLETED", label: "Completed & Paid" },
  ];

  const advancePOStatus = (orderId) => {
    const statusOrder = ["ISSUED", "ACKNOWLEDGED", "IN_TRANSIT", "DELIVERED", "COMPLETED"];
    setOrders(orders.map(o => {
      if (o.id === orderId) {
        const currIdx = statusOrder.indexOf(o.status);
        const nextStatus = currIdx < statusOrder.length - 1 ? statusOrder[currIdx + 1] : o.status;
        toast.success(`Order ${o.po_number} advanced to ${nextStatus}`, 'Status Updated');
        return { ...o, status: nextStatus };
      }
      return o;
    }));
  };

  const filteredOrders = orders.filter((o) => {
    const matchesSearch = 
      o.po_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.vendor_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.rfq_number.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (statusFilter === 'ALL') return true;
    return o.status === statusFilter;
  });

  return (
    <div className="page-body">
      {/* Page Title & Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <span className="badge badge-indigo">Execution Stage</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>SHA-256 Tamper-Protected PO Registry</span>
          </div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#FFF' }}>Purchase Order (PO) Lifecycle Tracker</h1>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button 
            className="btn btn-secondary" 
            onClick={() => {
              if (orders.length > 0) setSelectedPO(orders[0]);
            }}
            style={{ fontSize: '0.85rem' }}
          >
            <Printer size={16} /> Quick Print Latest PO
          </button>
        </div>
      </div>

      {/* Search & Status Filter Toolbar */}
      <div className="glass-panel" style={{ padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ position: 'relative', width: '320px' }}>
          <Search size={16} color="var(--text-dim)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search POs by number or vendor..." 
            className="form-input"
            style={{ width: '100%', paddingLeft: '38px', height: '38px', fontSize: '0.85rem' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <Filter size={14} /> Stage:
          </span>
          {['ALL', 'ISSUED', 'ACKNOWLEDGED', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              style={{
                background: statusFilter === st ? 'rgba(99, 102, 241, 0.25)' : 'rgba(30, 41, 59, 0.5)',
                border: `1px solid ${statusFilter === st ? '#6366F1' : '#1E293B'}`,
                color: statusFilter === st ? '#FFF' : 'var(--text-muted)',
                padding: '0.35rem 0.65rem',
                borderRadius: '8px',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* PO Cards List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {filteredOrders.length > 0 ? (
          filteredOrders.map((po) => {
            const currentStageIdx = stages.findIndex(s => s.key === po.status);

            return (
              <div key={po.id} className="glass-panel" style={{ padding: '1.75rem' }}>
                {/* Header Info */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.3rem' }}>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF' }}>{po.po_number}</h3>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Linked to {po.rfq_number}</span>
                      <span className="badge badge-emerald">
                        <ShieldCheck size={12} /> Tamper Verified
                      </span>
                    </div>
                    <div style={{ fontSize: '0.9rem', color: '#818CF8', fontWeight: 600 }}>
                      Vendor: {po.vendor_name}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Total Contract Amount</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#34D399' }}>
                      ₹{po.total_amount.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Status Stepper Progress Bar */}
                <div style={{ margin: '1.5rem 0', padding: '1.25rem', background: 'rgba(15, 23, 42, 0.8)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative' }}>
                    {stages.map((stage, idx) => {
                      const isCompleted = idx <= currentStageIdx;
                      const isCurrent = idx === currentStageIdx;

                      return (
                        <div key={stage.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, position: 'relative', zIndex: 2 }}>
                          <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            background: isCompleted ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)' : '#1E293B',
                            border: isCurrent ? '2px solid #6366F1' : '1px solid var(--border-color)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#FFF',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            boxShadow: isCurrent ? '0 0 12px var(--primary-glow)' : 'none',
                            marginBottom: '0.5rem'
                          }}>
                            {isCompleted ? <Check size={16} /> : idx + 1}
                          </div>
                          <span style={{
                            fontSize: '0.75rem',
                            fontWeight: isCurrent ? 700 : 500,
                            color: isCompleted ? '#FFF' : 'var(--text-dim)',
                            textAlign: 'center'
                          }}>
                            {stage.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Action Controls */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid rgba(30, 41, 59, 0.5)', flexWrap: 'wrap', gap: '1rem' }}>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Clock size={14} /> Expected Delivery Date: <strong style={{ color: '#FFF' }}>{po.delivery_date}</strong>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button 
                      className="btn btn-secondary" 
                      style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                      onClick={() => setSharePO(po)}
                    >
                      <Share2 size={14} color="#818CF8" /> Share Order
                    </button>

                    <button 
                      className="btn btn-secondary" 
                      style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                      onClick={() => setSelectedPO(po)}
                    >
                      <Printer size={14} /> Print / Export PDF
                    </button>

                    {po.status !== 'COMPLETED' && (
                      <button 
                        className="btn btn-emerald" 
                        style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                        onClick={() => advancePOStatus(po.id)}
                      >
                        <span>Advance Order Stage</span> <ArrowRight size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <Truck size={32} color="#6366F1" style={{ margin: '0 auto 0.75rem', opacity: 0.6 }} />
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#FFF' }}>No purchase orders match your filter</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
              Try searching for a different order or changing the stage filter.
            </div>
          </div>
        )}
      </div>

      {/* PO Printable Invoice Modal */}
      {selectedPO && (
        <POInvoiceModal po={selectedPO} onClose={() => setSelectedPO(null)} />
      )}

      {/* Multi-Channel Share Modal */}
      {sharePO && (
        <ShareModal 
          isOpen={!!sharePO} 
          onClose={() => setSharePO(null)} 
          title={`Purchase Order ${sharePO.po_number}`}
          docType="PURCHASE_ORDER"
          data={sharePO}
        />
      )}
    </div>
  );
};
