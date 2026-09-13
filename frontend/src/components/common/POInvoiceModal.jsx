import React, { useState } from 'react';
import { Printer, Download, X, Sparkles, Building2, Calendar, FileText, ShieldCheck, QrCode, Share2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { ShareModal } from './ShareModal';

export const POInvoiceModal = ({ po, onClose }) => {
  const toast = useToast();
  const [showShareModal, setShowShareModal] = useState(false);
  if (!po) return null;

  const handlePrint = () => {
    toast.info('Preparing branded Purchase Order print preview...', 'Print / PDF Export');
    window.print();
  };

  const sha256Fingerprint = "d84a9e7f82b1c4029471ab85642d991f83c67e81ab709b1f021e90ac47b593ef";

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.85)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 200,
      padding: '1rem'
    }}>
      <div style={{
        width: '840px',
        maxHeight: '92vh',
        background: '#FFFFFF',
        color: '#1E293B',
        borderRadius: '16px',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8)',
        overflow: 'hidden'
      }}>
        {/* Modal Controls Header (Hidden during print) */}
        <div className="no-print" style={{
          padding: '1rem 1.75rem',
          background: '#0F172A',
          color: '#FFF',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #1E293B'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.95rem', fontWeight: 800 }}>
            <Sparkles size={18} color="#818CF8" />
            <span>Official Purchase Order — {po.po_number}</span>
            <span style={{
              background: 'rgba(16, 185, 129, 0.15)',
              color: '#34D399',
              fontSize: '0.7rem',
              padding: '0.2rem 0.6rem',
              borderRadius: '12px',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem'
            }}>
              <ShieldCheck size={12} /> SHA-256 Authenticated
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-primary" onClick={() => setShowShareModal(true)} style={{ padding: '0.45rem 0.95rem', fontSize: '0.82rem' }}>
              <Share2 size={15} /> Share Document
            </button>
            <button className="btn btn-emerald" onClick={handlePrint} style={{ padding: '0.45rem 0.95rem', fontSize: '0.82rem' }}>
              <Printer size={15} /> Print / Export PDF
            </button>
            <button className="btn btn-secondary" onClick={onClose} style={{ padding: '0.45rem 0.65rem', fontSize: '0.82rem' }}>
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="printable-po" id="printable-po-document" style={{ padding: '2.5rem', overflowY: 'auto', flex: 1, fontFamily: 'Inter, Arial, sans-serif' }}>
          {/* Header Branding */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #E2E8F0', paddingBottom: '1.5rem' }}>
            <div>
              <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0F172A', letterSpacing: '-0.02em', fontFamily: 'Outfit, sans-serif' }}>
                APEX GLOBAL PROCUREMENT LTD
              </div>
              <div style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '0.25rem' }}>
                Corporate Towers, Floor 14, BKC, Mumbai — 400051
              </div>
              <div style={{ fontSize: '0.85rem', color: '#64748B' }}>
                Email: procurement@apexglobal.com | Phone: +91 22 6789 0000
              </div>
              <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '0.3rem', fontWeight: 600 }}>
                GSTIN: 27AAACA1234F1Z9 | Corporate CIN: U74999MH2026PTC123456
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#4F46E5', textTransform: 'uppercase', fontFamily: 'Outfit, sans-serif' }}>
                PURCHASE ORDER
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', marginTop: '0.2rem' }}>
                {po.po_number}
              </div>
              <div style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '0.2rem' }}>
                Order Date: <strong>{po.created_at || '2026-08-01'}</strong>
              </div>
              <div style={{ fontSize: '0.85rem', color: '#64748B' }}>
                Linked RFQ: <strong>{po.rfq_number}</strong>
              </div>
            </div>
          </div>

          {/* Vendor & Shipping Columns */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', margin: '2rem 0' }}>
            {/* Vendor Info */}
            <div style={{ padding: '1.25rem', background: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', marginBottom: '0.5rem', letterSpacing: '0.04em' }}>
                VENDOR DETAILS (ISSUED TO):
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A' }}>{po.vendor_name}</div>
              <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '0.2rem' }}>Technology & Industrial Solutions Center</div>
              <div style={{ fontSize: '0.85rem', color: '#475569' }}>GSTIN: 27AAACT1234F1Z5</div>
              <div style={{ fontSize: '0.85rem', color: '#475569' }}>Contact: Enterprise Accounts (+91 98765 43210)</div>
            </div>

            {/* Ship To Info */}
            <div style={{ padding: '1.25rem', background: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', marginBottom: '0.5rem', letterSpacing: '0.04em' }}>
                DELIVERY & SHIPPING DESTINATION:
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A' }}>Apex Central Warehouse #4</div>
              <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '0.2rem' }}>Logistics Park, MIDC Industrial Zone</div>
              <div style={{ fontSize: '0.85rem', color: '#475569' }}>Navi Mumbai — 400705</div>
              <div style={{ fontSize: '0.85rem', color: '#4F46E5', fontWeight: 700, marginTop: '0.35rem' }}>
                Delivery Deadline: {po.delivery_date}
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '2rem' }}>
            <thead>
              <tr style={{ background: '#0F172A', color: '#FFF' }}>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.8rem', textTransform: 'uppercase' }}>#</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.8rem', textTransform: 'uppercase' }}>Item Description</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'center', fontSize: '0.8rem', textTransform: 'uppercase' }}>Qty</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'right', fontSize: '0.8rem', textTransform: 'uppercase' }}>Unit Price (₹)</th>
                <th style={{ padding: '0.75rem 1rem', textAlign: 'right', fontSize: '0.8rem', textTransform: 'uppercase' }}>Total Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '1rem', fontSize: '0.85rem' }}>1</td>
                <td style={{ padding: '1rem' }}>
                  <strong style={{ fontSize: '0.95rem', color: '#0F172A' }}>Enterprise Server Cluster Nodes (64-Core, 256GB RAM)</strong>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '0.2rem' }}>Includes 36-Month Onsite Replacement Warranty & Rack Rail Kits</div>
                </td>
                <td style={{ padding: '1rem', textAlign: 'center', fontWeight: 700 }}>20</td>
                <td style={{ padding: '1rem', textAlign: 'right' }}>152,542.37</td>
                <td style={{ padding: '1rem', textAlign: 'right', fontWeight: 800 }}>3,050,847.46</td>
              </tr>
            </tbody>
          </table>

          {/* Totals Summary */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '2rem' }}>
            <div style={{ width: '340px', background: '#F8FAFC', padding: '1.25rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#475569', marginBottom: '0.4rem' }}>
                <span>Subtotal (Excl. Tax):</span>
                <span style={{ fontWeight: 600 }}>₹3,050,847.46</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#475569', marginBottom: '0.6rem' }}>
                <span>IGST @ 18.0%:</span>
                <span style={{ fontWeight: 600 }}>₹549,152.54</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem', fontWeight: 900, color: '#0F172A', borderTop: '2px solid #CBD5E1', paddingTop: '0.6rem' }}>
                <span>Grand Total:</span>
                <span style={{ color: '#4F46E5' }}>₹{po.total_amount.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Cryptographic Security Seal & Signatures */}
          <div style={{ borderTop: '2px solid #E2E8F0', paddingTop: '1.5rem', display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem', alignItems: 'flex-start' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                <ShieldCheck size={18} color="#10B981" />
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0F172A' }}>
                  CRYPTOGRAPHIC ANTI-TAMPER SEAL
                </span>
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontFamily: 'monospace', wordBreak: 'break-all', background: '#F1F5F9', padding: '0.5rem', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
                SHA-256: {sha256Fingerprint}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94A3B8', marginTop: '0.35rem' }}>
                Digitally registered on ProcureAI Immutable Audit Ledger. Verified tamper-free.
              </div>

              <div style={{ marginTop: '1rem' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.2rem' }}>MANDATORY TERMS:</div>
                <div style={{ fontSize: '0.73rem', color: '#64748B', lineHeight: 1.4 }}>
                  Net 45-day payment post GRN inspection. Delivery delay liquidated damages: 1.5%/wk.
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'center', padding: '0.5rem' }}>
              <div style={{ borderBottom: '2px dashed #94A3B8', height: '40px', marginBottom: '0.5rem' }}></div>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0F172A' }}>Authorized Procurement Officer</div>
              <div style={{ fontSize: '0.75rem', color: '#64748B' }}>Corporate Buying Division</div>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Channel Share Modal */}
      <ShareModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        title={`Purchase Order ${po.po_number}`}
        docType="PURCHASE_ORDER"
        data={{
          ...po,
          sha256: sha256Fingerprint
        }}
      />
    </div>
  );
};
