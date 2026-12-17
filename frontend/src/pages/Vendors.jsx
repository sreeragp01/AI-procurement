import React, { useEffect, useState } from 'react';
import { vendorsAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Building2, Star, Plus, ShieldCheck, CheckCircle2, Phone, Mail, MapPin } from 'lucide-react';

export const Vendors = () => {
  const toast = useToast();
  const [vendors, setVendors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newVendor, setNewVendor] = useState({ company_name: '', contact_person: '', email: '', phone: '', city: 'Mumbai', tax_id: '', category_id: '' });

  const loadData = async () => {
    try {
      setLoading(true);
      const [vRes, cRes] = await Promise.all([
        vendorsAPI.getVendors(),
        vendorsAPI.getCategories().catch(() => ({ data: [] }))
      ]);
      const vList = Array.isArray(vRes?.data) ? vRes.data : (vRes?.data?.results || []);
      const cList = Array.isArray(cRes?.data) ? cRes.data : (cRes?.data?.results || []);
      setVendors(vList);
      setCategories(cList);
      if (cList.length > 0) {
        setNewVendor((prev) => ({ ...prev, category_id: prev.category_id || cList[0].id }));
      }
    } catch (err) {
      console.error("Error loading vendors:", err);
      toast?.error?.("Could not load vendors from server", "Load Error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddVendor = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const catIds = newVendor.category_id
        ? [newVendor.category_id]
        : (categories[0]?.id ? [categories[0].id] : []);
      const payload = {
        company_name: newVendor.company_name,
        contact_person: newVendor.contact_person,
        email: newVendor.email,
        phone: newVendor.phone,
        city: newVendor.city || 'Mumbai',
        tax_id: newVendor.tax_id || '',
        category_ids: catIds
      };
      const res = await vendorsAPI.createVendor(payload);
      if (res?.data) {
        setVendors((prev) => [res.data, ...prev]);
      } else {
        await loadData();
      }
      toast?.success?.(`Vendor "${newVendor.company_name}" saved to directory`, "Vendor Created");
      setShowModal(false);
      setNewVendor({ company_name: '', contact_person: '', email: '', phone: '', city: 'Mumbai', tax_id: '', category_id: categories[0]?.id || '' });
    } catch (err) {
      const errMsg = err?.data ? JSON.stringify(err.data) : err.message;
      toast?.error?.(errMsg || "Failed to create vendor", "Validation Error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#FFF' }}>Vendor Directory & AI Scores</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
            Manage supplier profiles, verified tax IDs, and AI-computed risk metrics.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> Add New Vendor
        </button>
      </div>

      {/* Vendor Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
        {vendors.map((v) => (
          <div key={v.id} className="glass-panel glass-panel-hover" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              {/* Header Pill */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '10px',
                    background: 'rgba(99, 102, 241, 0.15)',
                    border: '1px solid rgba(99, 102, 241, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Building2 size={22} color="#818CF8" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#FFF' }}>{v.company_name}</h3>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <MapPin size={12} /> {v.city}, {v.country}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', background: 'rgba(245, 158, 11, 0.15)', padding: '0.2rem 0.5rem', borderRadius: '6px', color: '#FBBF24', fontSize: '0.8rem', fontWeight: 700 }}>
                  <Star size={12} fill="#FBBF24" /> {v.rating}
                </div>
              </div>

              {/* Tax & Contact details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Phone size={14} /> {v.phone}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Mail size={14} /> {v.email}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '0.2rem' }}>
                  GST/Tax ID: <code style={{ color: '#818CF8' }}>{v.tax_id}</code>
                </div>
              </div>

              {/* AI Performance Score Card */}
              <div style={{ background: 'rgba(15, 23, 42, 0.9)', borderRadius: 'var(--radius-sm)', padding: '0.85rem', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <ShieldCheck size={14} color="#34D399" /> AI Quality Scorecard
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.8rem' }}>
                  <div>
                    <span style={{ color: 'var(--text-dim)' }}>Quality Rating: </span>
                    <strong style={{ color: '#FFF' }}>{v.quality_score || v.ai_performance_score?.quality_score || 95}%</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-dim)' }}>On-Time Delivery: </span>
                    <strong style={{ color: '#34D399' }}>{v.on_time_delivery_rate || v.ai_performance_score?.on_time_delivery_rate || 92}%</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Category Badges */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', paddingTop: '0.85rem', borderTop: '1px solid rgba(30, 41, 59, 0.5)' }}>
              <span className="badge badge-indigo">
                {v.categories_details?.[0]?.name || "IT Hardware"}
              </span>
              <span className={`badge ${v.risk_level === 'MEDIUM' ? 'badge-amber' : 'badge-emerald'}`}>
                {v.risk_level || 'LOW RISK'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Add Vendor Modal */}
      {showModal && (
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
          <div className="glass-panel" style={{ width: '450px', padding: '2rem', background: '#0F172A', border: '1px solid var(--border-glow)' }}>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#FFF', marginBottom: '1.25rem' }}>Add New Vendor</h2>
            
            <form onSubmit={handleAddVendor}>
              <div className="form-group">
                <label className="form-label">Company Name</label>
                <input 
                  type="text" 
                  required 
                  value={newVendor.company_name} 
                  onChange={(e) => setNewVendor({...newVendor, company_name: e.target.value})} 
                  className="form-input" 
                  placeholder="e.g. Apex Industrial Supplies" 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Contact Person</label>
                <input 
                  type="text" 
                  required 
                  value={newVendor.contact_person} 
                  onChange={(e) => setNewVendor({...newVendor, contact_person: e.target.value})} 
                  className="form-input" 
                  placeholder="e.g. Rajesh Kumar" 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" 
                  required 
                  value={newVendor.email} 
                  onChange={(e) => setNewVendor({...newVendor, email: e.target.value})} 
                  className="form-input" 
                  placeholder="sales@vendor.com" 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input 
                  type="text" 
                  required 
                  value={newVendor.phone} 
                  onChange={(e) => setNewVendor({...newVendor, phone: e.target.value})} 
                  className="form-input" 
                  placeholder="+91 98765 43210" 
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  value={newVendor.category_id}
                  onChange={(e) => setNewVendor({...newVendor, category_id: e.target.value})}
                  className="form-select"
                  required
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Vendor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
