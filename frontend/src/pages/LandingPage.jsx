import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Sparkles, 
  ArrowRight, 
  Scale, 
  ShieldAlert, 
  Bot, 
  FileText, 
  Building2, 
  CheckCircle2, 
  Zap, 
  TrendingUp, 
  DollarSign,
  ShieldCheck,
  Users,
  Award,
  Lock,
  Layers,
  Activity,
  Clock,
  ChevronDown,
  ChevronUp,
  Sliders,
  BarChart3,
  Check,
  Cpu,
  FileSpreadsheet,
  FileCheck2,
  AlertTriangle
} from 'lucide-react';

export const LandingPage = () => {
  const navigate = useNavigate();

  // Interactive Product Showcase State
  const [activeTab, setActiveTab] = useState('quote_matrix');

  // ROI Calculator State
  const [poVolume, setPoVolume] = useState(120); // orders per month
  const [avgPoValue, setAvgPoValue] = useState(15000); // average order value in $

  // Pricing Toggle (Monthly vs Annual)
  const [billingCycle, setBillingCycle] = useState('annual'); // 'monthly' | 'annual'

  // FAQ Accordion State
  const [expandedFaq, setExpandedFaq] = useState(0);

  // Derived ROI calculations
  const hoursSavedPerMonth = Math.round(poVolume * 2.2);
  const costSavingsPerMonth = Math.round(poVolume * avgPoValue * 0.082);
  const cycleDaysCurrent = 24;
  const cycleDaysAutonomous = 3.8;

  const faqs = [
    {
      q: "How does the AI Quotation OCR & Matrix comparison work?",
      a: "Vendors upload PDF, Excel, or scanned quotations. Our engine extracts line-item pricing, quantities, delivery lead times, warranty periods, and payment terms into structured JSON. A cryptographic SHA-256 fingerprint is immediately stamped on each quotation to detect any subsequent document tampering. Finally, our multi-criteria weighted scoring algorithm benchmarks all quotes and recommends the optimal winner."
    },
    {
      q: "How does multi-tenant data isolation work for our organization?",
      a: "Every organization is assigned an isolated workspace tenant ID. All database queries, audit ledger events, vendor quotations, and internal approvals are strictly scoped at the database layer. Cross-tenant access is cryptographically blocked with anti-IDOR checks on every API endpoint."
    },
    {
      q: "Can we automate the complete 8-stage procurement cycle end-to-end?",
      a: "Yes! The platform natively orchestrates the complete workflow: 1. Purchase Requisition ➔ 2. Automated RFQ Dispatch ➔ 3. Multi-Vendor Quotation OCR ➔ 4. AI Multi-Criteria Scoring ➔ 5. Purchase Order Generation ➔ 6. Goods Receipt Note (GRN) Inspection ➔ 7. Automated 3-Way Matching (PO, GRN, Invoice) ➔ 8. Bank RTGS Disbursement, cutting cycle turnaround time down to 3.8 days."
    },
    {
      q: "What does the Contract Risk Audit Studio detect?",
      a: "The studio scans vendor MSAs, SLAs, and order contracts against enterprise legal baselines. It flags missing liquidated damages clauses for delayed deliveries, uncapped indemnification risks, unfavorable dispute resolution jurisdictions, and ambiguous intellectual property transfer clauses."
    },
    {
      q: "What happens when our 14-Day Free Growth Trial expires?",
      a: "Your data, vendor directories, and audit ledgers remain completely safe and intact. You can choose to upgrade to our Startup Starter or Growth tier, or transition to our custom Enterprise tier with dedicated ERP webhooks (SAP, Oracle, NetSuite)."
    }
  ];

  return (
    <div style={{ background: '#090D16', color: '#F8FAFC', minHeight: '100vh', fontFamily: 'Inter, sans-serif', overflowX: 'hidden' }}>
      
      {/* 1. STICKY MODERN NAVIGATION BAR */}
      <header style={{
        height: '80px',
        borderBottom: '1px solid rgba(30, 41, 59, 0.8)',
        background: 'rgba(9, 13, 22, 0.85)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 clamp(1.5rem, 5vw, 4rem)',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        {/* Brand Logo */}
        <div 
          onClick={() => navigate('/landing')} 
          style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', cursor: 'pointer' }}
        >
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 20px rgba(99, 102, 241, 0.5)'
          }}>
            <Sparkles size={24} color="#FFF" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF', fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.02em' }}>ProcureAI</span>
              <span style={{ 
                background: 'rgba(16, 185, 129, 0.15)', 
                color: '#34D399', 
                border: '1px solid rgba(16, 185, 129, 0.3)', 
                fontSize: '0.65rem', 
                fontWeight: 700, 
                padding: '0.15rem 0.5rem', 
                borderRadius: '12px' 
              }}>
                v2.4 LIVE
              </span>
            </div>
            <span style={{ fontSize: '0.7rem', color: '#818CF8', fontWeight: 700, letterSpacing: '0.05em', display: 'block' }}>
              AUTONOMOUS ENTERPRISE COPILOT
            </span>
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <nav style={{ display: 'flex', gap: '2.25rem', fontSize: '0.9rem', fontWeight: 600, color: '#94A3B8' }}>
          <a href="#offerings" style={{ color: 'inherit', textDecoration: 'none', transition: 'color 0.2s' }}>What We Provide</a>
          <a href="#interactive-demo" style={{ color: 'inherit', textDecoration: 'none', transition: 'color 0.2s' }}>Interactive Demo</a>
          <a href="#roi-calculator" style={{ color: 'inherit', textDecoration: 'none', transition: 'color 0.2s' }}>ROI Calculator</a>
          <a href="#pricing" style={{ color: 'inherit', textDecoration: 'none', transition: 'color 0.2s' }}>Pricing & Plans</a>
          <a href="#faqs" style={{ color: 'inherit', textDecoration: 'none', transition: 'color 0.2s' }}>FAQs</a>
        </nav>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button 
            className="btn btn-secondary" 
            onClick={() => navigate('/login')} 
            style={{ padding: '0.6rem 1.25rem', borderRadius: '10px' }}
          >
            Sign In
          </button>
          <button 
            className="btn btn-primary" 
            onClick={() => navigate('/login')} 
            style={{ padding: '0.6rem 1.4rem', borderRadius: '10px' }}
          >
            <span>Start 14-Day Free Trial</span> 
            <ArrowRight size={16} />
          </button>
        </div>
      </header>

      {/* 2. HERO SECTION */}
      <section style={{ 
        padding: '5.5rem clamp(1.5rem, 5vw, 4rem) 4rem', 
        textAlign: 'center', 
        position: 'relative', 
        overflow: 'hidden' 
      }}>
        {/* Glowing Ambient Background Orbs */}
        <div style={{
          position: 'absolute',
          top: '15%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '750px',
          height: '420px',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.3) 0%, rgba(16, 185, 129, 0.12) 45%, transparent 70%)',
          filter: 'blur(80px)',
          pointerEvents: 'none'
        }}></div>

        {/* Floating Release Pill Badge */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(99, 102, 241, 0.12)', border: '1px solid rgba(99, 102, 241, 0.35)', padding: '0.45rem 1.25rem', borderRadius: '24px', marginBottom: '1.75rem' }}>
          <Sparkles size={16} color="#818CF8" />
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#A5B4FC' }}>
            Next-Gen Autonomous AI Procurement OS • Enterprise Multi-Tenant Ready
          </span>
        </div>

        {/* Headline */}
        <h1 style={{
          fontSize: 'clamp(2.5rem, 5.5vw, 4.2rem)',
          fontWeight: 900,
          fontFamily: 'Outfit, sans-serif',
          color: '#FFF',
          lineHeight: 1.12,
          maxWidth: '1000px',
          margin: '0 auto 1.5rem',
          letterSpacing: '-0.03em'
        }}>
          Transform Chaotic Vendor Bidding into an{' '}
          <span style={{
            background: 'linear-gradient(135deg, #818CF8 0%, #34D399 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Autonomous 3.8-Day AI Cycle
          </span>
        </h1>

        {/* Subtitle */}
        <p style={{
          fontSize: 'clamp(1.05rem, 2vw, 1.25rem)',
          color: '#94A3B8',
          maxWidth: '820px',
          margin: '0 auto 2.75rem',
          lineHeight: 1.65
        }}>
          From PDF quotation OCR with cryptographic SHA-256 tamper verification, to multi-criteria winner scoring, contract risk redlining, and automated 3-way invoice matching—engineered to cut corporate procurement cycle time by 85%.
        </p>

        {/* Dual Primary Call-to-Actions */}
        <div style={{ display: 'flex', gap: '1.25rem', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '3.5rem' }}>
          <button 
            className="btn btn-primary" 
            style={{ padding: '0.95rem 2.25rem', fontSize: '1.05rem', borderRadius: '12px' }} 
            onClick={() => navigate('/login')}
          >
            <span>Start 14-Day Free Growth Trial</span> 
            <ArrowRight size={20} />
          </button>
          
          <button 
            className="btn btn-secondary" 
            style={{ padding: '0.95rem 2.25rem', fontSize: '1.05rem', borderRadius: '12px' }} 
            onClick={() => navigate('/login')}
          >
            <Cpu size={20} color="#34D399" />
            <span>Launch Live Sandbox Demo</span>
          </button>
        </div>

        {/* Enterprise Security & Trust Indicators */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 'clamp(1rem, 3vw, 2.5rem)',
          flexWrap: 'wrap',
          color: '#64748B',
          fontSize: '0.85rem',
          fontWeight: 600,
          borderTop: '1px solid rgba(30, 41, 59, 0.6)',
          maxWidth: '850px',
          margin: '0 auto 4rem',
          paddingTop: '1.75rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck size={18} color="#10B981" />
            <span>Strict Anti-IDOR Tenant Isolation</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lock size={18} color="#6366F1" />
            <span>SHA-256 Quotation Tamper Seal</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Activity size={18} color="#F59E0B" />
            <span>Automated 3-Way Match Auditing</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle2 size={18} color="#34D399" />
            <span>99.98% High-Availability SLA</span>
          </div>
        </div>

        {/* 3. INTERACTIVE PRODUCT SHOWCASE TABBED PREVIEW */}
        <div id="interactive-demo" className="glass-panel" style={{
          maxWidth: '1150px',
          margin: '0 auto',
          padding: '2.5rem',
          border: '1px solid rgba(99, 102, 241, 0.4)',
          borderRadius: '24px',
          boxShadow: '0 30px 70px -15px rgba(0, 0, 0, 0.8)',
          textAlign: 'left',
          position: 'relative'
        }}>
          {/* Header Bar with Window Controls & Interactive Selector */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: '2rem', 
            borderBottom: '1px solid #1E293B', 
            paddingBottom: '1.25rem',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#EF4444' }}></span>
                <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#F59E0B' }}></span>
                <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#10B981' }}></span>
              </div>
              <span style={{ fontSize: '0.9rem', color: '#94A3B8', fontWeight: 600, fontFamily: 'Outfit, sans-serif', marginLeft: '0.5rem' }}>
                ProcureAI Autonomous Engine Control Center
              </span>
            </div>

            {/* Interactive Tab Switcher */}
            <div style={{ 
              display: 'flex', 
              background: 'rgba(15, 23, 42, 0.8)', 
              borderRadius: '10px', 
              padding: '0.3rem', 
              border: '1px solid #1E293B',
              gap: '0.35rem'
            }}>
              <button 
                onClick={() => setActiveTab('quote_matrix')}
                style={{
                  background: activeTab === 'quote_matrix' ? '#6366F1' : 'transparent',
                  color: activeTab === 'quote_matrix' ? '#FFF' : '#94A3B8',
                  border: 'none',
                  padding: '0.45rem 0.9rem',
                  borderRadius: '7px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                1. AI Quote Matrix
              </button>
              <button 
                onClick={() => setActiveTab('8_stage_cycle')}
                style={{
                  background: activeTab === '8_stage_cycle' ? '#6366F1' : 'transparent',
                  color: activeTab === '8_stage_cycle' ? '#FFF' : '#94A3B8',
                  border: 'none',
                  padding: '0.45rem 0.9rem',
                  borderRadius: '7px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                2. 8-Stage Lifecycle
              </button>
              <button 
                onClick={() => setActiveTab('contract_audit')}
                style={{
                  background: activeTab === 'contract_audit' ? '#6366F1' : 'transparent',
                  color: activeTab === 'contract_audit' ? '#FFF' : '#94A3B8',
                  border: 'none',
                  padding: '0.45rem 0.9rem',
                  borderRadius: '7px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                3. Contract Risk Audit
              </button>
              <button 
                onClick={() => setActiveTab('spend_forecast')}
                style={{
                  background: activeTab === 'spend_forecast' ? '#6366F1' : 'transparent',
                  color: activeTab === 'spend_forecast' ? '#FFF' : '#94A3B8',
                  border: 'none',
                  padding: '0.45rem 0.9rem',
                  borderRadius: '7px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                4. Spend Forecasting
              </button>
            </div>
          </div>

          {/* TAB 1: AI QUOTE COMPARISON MATRIX */}
          {activeTab === 'quote_matrix' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF' }}>
                    RFQ-2026-904: High-Performance Enterprise Server Clusters
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.25rem' }}>
                    <span style={{ fontSize: '0.82rem', color: '#94A3B8' }}>3 Vendor Quotes Extracted via Deep OCR</span>
                    <span className="badge badge-emerald"><CheckCircle2 size={13} /> SHA-256 Verified Tamper-Proof</span>
                  </div>
                </div>
                <button className="btn btn-secondary" onClick={() => navigate('/ai-quote-comparison')} style={{ fontSize: '0.82rem', padding: '0.45rem 0.9rem' }}>
                  Open Full Matrix Engine →
                </button>
              </div>

              {/* 3 Columns Comparison */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
                {/* Winner Card */}
                <div style={{ 
                  padding: '1.5rem', 
                  background: 'rgba(16, 185, 129, 0.08)', 
                  borderRadius: '16px', 
                  border: '2px solid rgba(16, 185, 129, 0.4)',
                  position: 'relative'
                }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: '#10B981', color: '#FFF', fontSize: '0.7rem', fontWeight: 800, padding: '0.2rem 0.75rem', borderRadius: '12px', marginBottom: '0.75rem' }}>
                    <Award size={13} /> RECOMMENDED WINNER (Score: 94.2/100)
                  </div>
                  <h4 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#FFF' }}>TechCorp Hardware Ltd</h4>
                  <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#34D399', margin: '0.5rem 0' }}>₹3,600,000</div>
                  
                  <div style={{ fontSize: '0.82rem', color: '#CBD5E1', display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '1rem', borderTop: '1px solid rgba(16, 185, 129, 0.2)', paddingTop: '0.75rem' }}>
                    <div>⚡ <strong>Delivery Lead:</strong> 5 Business Days</div>
                    <div>🛡️ <strong>Warranty:</strong> 36-Month On-Site Replacement</div>
                    <div>💳 <strong>Payment:</strong> Net 45 Days (Lowest Cash Flow Drag)</div>
                    <div>📄 <strong>OCR Integrity:</strong> <span style={{ fontFamily: 'monospace', color: '#34D399' }}>a4f8...c1e9</span></div>
                  </div>
                </div>

                {/* Second Vendor */}
                <div style={{ 
                  padding: '1.5rem', 
                  background: 'rgba(30, 41, 59, 0.6)', 
                  borderRadius: '16px', 
                  border: '1px solid #1E293B'
                }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#818CF8', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                    ⚡ Fastest Turnaround (Score: 81.6/100)
                  </div>
                  <h4 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#FFF' }}>Nexus Digital Solutions</h4>
                  <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#FFF', margin: '0.5rem 0' }}>₹3,850,000</div>
                  
                  <div style={{ fontSize: '0.82rem', color: '#94A3B8', display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '1rem', borderTop: '1px solid #1E293B', paddingTop: '0.75rem' }}>
                    <div>⚡ <strong>Delivery Lead:</strong> 3 Business Days</div>
                    <div>🛡️ <strong>Warranty:</strong> 12-Month Standard Depot</div>
                    <div>💳 <strong>Payment:</strong> 50% Advance Required</div>
                    <div>📄 <strong>OCR Integrity:</strong> <span style={{ fontFamily: 'monospace', color: '#818CF8' }}>e7b2...9f31</span></div>
                  </div>
                </div>

                {/* Third Vendor */}
                <div style={{ 
                  padding: '1.5rem', 
                  background: 'rgba(30, 41, 59, 0.6)', 
                  borderRadius: '16px', 
                  border: '1px solid #1E293B'
                }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#F59E0B', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                    ⚠️ High Penalty Terms (Score: 72.0/100)
                  </div>
                  <h4 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#FFF' }}>Prime Logistics Corp</h4>
                  <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#FFF', margin: '0.5rem 0' }}>₹3,520,000</div>
                  
                  <div style={{ fontSize: '0.82rem', color: '#94A3B8', display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '1rem', borderTop: '1px solid #1E293B', paddingTop: '0.75rem' }}>
                    <div>⚡ <strong>Delivery Lead:</strong> 18 Business Days</div>
                    <div>🛡️ <strong>Warranty:</strong> 6-Month Limited Parts</div>
                    <div>💳 <strong>Payment:</strong> 100% Advance Prior to Dispatch</div>
                    <div>📄 <strong>OCR Integrity:</strong> <span style={{ fontFamily: 'monospace', color: '#F59E0B' }}>89da...04c8</span></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: 8-STAGE LIFECYCLE SIMULATION */}
          {activeTab === '8_stage_cycle' && (
            <div>
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF' }}>
                  Autonomous 8-Stage Zero-Bottleneck Procurement Cycle
                </h3>
                <p style={{ fontSize: '0.85rem', color: '#94A3B8', marginTop: '0.25rem' }}>
                  Total average processing timeline compressed from 26 days down to 3.8 days.
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                {[
                  { step: '01', title: 'Requisition', desc: 'AI verifies budget & specs', time: '12 min', status: 'Completed', color: '#10B981' },
                  { step: '02', title: 'RFQ Dispatch', desc: 'Auto-sent to verified vendors', time: '1.5 hrs', status: 'Completed', color: '#10B981' },
                  { step: '03', title: 'Quote OCR', desc: 'SHA-256 stamped ingestion', time: '45 sec', status: 'Completed', color: '#10B981' },
                  { step: '04', title: 'AI Scoring', desc: '4-pillar matrix recommendation', time: '2 min', status: 'Completed', color: '#10B981' },
                  { step: '05', title: 'PO Issue', desc: 'Dynamic ERP contract gen', time: '4 hrs', status: 'Completed', color: '#10B981' },
                  { step: '06', title: 'GRN Inspection', desc: 'Warehouse digital receipt', time: '2.5 days', status: 'Active', color: '#6366F1' },
                  { step: '07', title: '3-Way Match', desc: 'PO + GRN + Invoice aligned', time: '10 sec', status: 'Queued', color: '#94A3B8' },
                  { step: '08', title: 'Disbursement', desc: 'RTGS release approval', time: 'Auto', status: 'Queued', color: '#94A3B8' }
                ].map((item, idx) => (
                  <div key={idx} style={{ 
                    padding: '1rem', 
                    background: 'rgba(30, 41, 59, 0.5)', 
                    borderRadius: '12px', 
                    border: `1px solid ${item.status === 'Active' ? '#6366F1' : '#1E293B'}` 
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, color: item.color }}>STEP {item.step}</span>
                      <span style={{ fontSize: '0.7rem', color: '#94A3B8' }}>{item.time}</span>
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#FFF', margin: '0.3rem 0' }}>{item.title}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94A3B8', lineHeight: 1.4 }}>{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: CONTRACT RISK AUDIT */}
          {activeTab === 'contract_audit' && (
            <div>
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF' }}>
                  AI Legal Risk Scanner: Master Services Agreement #2026-MSA
                </h3>
                <p style={{ fontSize: '0.85rem', color: '#94A3B8', marginTop: '0.25rem' }}>
                  Scans contract PDFs clause-by-clause to eliminate liability loopholes and penalty omissions.
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
                <div style={{ padding: '1.25rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '12px', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#EF4444', fontWeight: 800, fontSize: '0.85rem' }}>
                    <AlertTriangle size={16} /> CRITICAL CLAUSE RISK: Liquidated Damages Missing
                  </div>
                  <p style={{ fontSize: '0.8rem', color: '#CBD5E1', margin: '0.5rem 0', lineHeight: 1.5 }}>
                    Vendor contract lacks a standard 1.5% per week penalty for late server deliveries. Projected financial delay exposure: ₹450,000.
                  </p>
                  <div style={{ fontSize: '0.75rem', color: '#FCA5A5', fontWeight: 700 }}>
                    💡 AI Recommendation: Mandate Section 7.2 Delay Compensation Clause.
                  </div>
                </div>

                <div style={{ padding: '1.25rem', background: 'rgba(245, 158, 11, 0.1)', borderRadius: '12px', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#F59E0B', fontWeight: 800, fontSize: '0.85rem' }}>
                    <ShieldAlert size={16} /> MODERATE RISK: Uncapped Indemnity Liability
                  </div>
                  <p style={{ fontSize: '0.8rem', color: '#CBD5E1', margin: '0.5rem 0', lineHeight: 1.5 }}>
                    Clause 14.1 imposes unlimited indemnity on client side without reciprocal IP protection from vendor.
                  </p>
                  <div style={{ fontSize: '0.75rem', color: '#FDE68A', fontWeight: 700 }}>
                    💡 AI Recommendation: Cap indemnity at 2x annual contract value.
                  </div>
                </div>

                <div style={{ padding: '1.25rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#10B981', fontWeight: 800, fontSize: '0.85rem' }}>
                    <CheckCircle2 size={16} /> COMPLIANT: Intellectual Property & Warranty
                  </div>
                  <p style={{ fontSize: '0.8rem', color: '#CBD5E1', margin: '0.5rem 0', lineHeight: 1.5 }}>
                    Clause 19 confirms full client ownership of all custom firmware configurations and 36-month hardware support.
                  </p>
                  <div style={{ fontSize: '0.75rem', color: '#6EE7B7', fontWeight: 700 }}>
                    ✅ Risk Level: Verified Safe.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SPEND FORECASTING */}
          {activeTab === 'spend_forecast' && (
            <div>
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF' }}>
                  Live Predictive Spend Intelligence & Anomaly Guard
                </h3>
                <p style={{ fontSize: '0.85rem', color: '#94A3B8', marginTop: '0.25rem' }}>
                  Tracks quarterly category burn rates and fires proactive budget overrun alerts.
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
                <div style={{ padding: '1.25rem', background: 'rgba(30, 41, 59, 0.6)', borderRadius: '12px', border: '1px solid #1E293B' }}>
                  <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Q3 Total Procurement Spend</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#FFF', margin: '0.3rem 0' }}>₹14,850,000</div>
                  <div style={{ fontSize: '0.75rem', color: '#10B981' }}>+4.2% within allocated budget</div>
                </div>

                <div style={{ padding: '1.25rem', background: 'rgba(30, 41, 59, 0.6)', borderRadius: '12px', border: '1px solid #1E293B' }}>
                  <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>AI Projected Q4 Runway</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#818CF8', margin: '0.3rem 0' }}>₹18,200,000</div>
                  <div style={{ fontSize: '0.75rem', color: '#A5B4FC' }}>Forecasted 11.2% seasonal volume bump</div>
                </div>

                <div style={{ padding: '1.25rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                  <div style={{ fontSize: '0.75rem', color: '#34D399' }}>AI Realized Negotiation Savings</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#34D399', margin: '0.3rem 0' }}>₹2,340,000</div>
                  <div style={{ fontSize: '0.75rem', color: '#6EE7B7' }}>14.8% below historic manual RFQs</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. METRICS / PROOF COUNTER BAR */}
      <section style={{ borderTop: '1px solid #1E293B', borderBottom: '1px solid #1E293B', background: '#0F172A', padding: '3.5rem clamp(1.5rem, 5vw, 4rem)' }}>
        <div style={{ maxWidth: '1150px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '2.5rem', textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: '3rem', fontWeight: 900, color: '#6366F1', fontFamily: 'Outfit, sans-serif' }}>85%</div>
            <div style={{ fontSize: '0.9rem', color: '#CBD5E1', fontWeight: 700, marginTop: '0.3rem' }}>Cycle Time Reduction</div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '0.2rem' }}>From 26 days down to 3.8 days</div>
          </div>
          <div>
            <div style={{ fontSize: '3rem', fontWeight: 900, color: '#10B981', fontFamily: 'Outfit, sans-serif' }}>14.2%</div>
            <div style={{ fontSize: '0.9rem', color: '#CBD5E1', fontWeight: 700, marginTop: '0.3rem' }}>Average Cost Savings</div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '0.2rem' }}>Through AI multi-quote benchmarking</div>
          </div>
          <div>
            <div style={{ fontSize: '3rem', fontWeight: 900, color: '#F59E0B', fontFamily: 'Outfit, sans-serif' }}>100%</div>
            <div style={{ fontSize: '0.9rem', color: '#CBD5E1', fontWeight: 700, marginTop: '0.3rem' }}>Cryptographic Tamper Defense</div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '0.2rem' }}>SHA-256 PDF integrity stamping</div>
          </div>
          <div>
            <div style={{ fontSize: '3rem', fontWeight: 900, color: '#EC4899', fontFamily: 'Outfit, sans-serif' }}>0</div>
            <div style={{ fontSize: '0.9rem', color: '#CBD5E1', fontWeight: 700, marginTop: '0.3rem' }}>Spreadsheet Errors</div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '0.2rem' }}>Automated 3-way invoice matching</div>
          </div>
        </div>
      </section>

      {/* 5. "WHAT WE PROVIDE" (6 CORE ARCHITECTURAL PILLARS) */}
      <section id="offerings" style={{ padding: '6rem clamp(1.5rem, 5vw, 4rem)' }}>
        <div style={{ maxWidth: '1150px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
            <span className="badge badge-indigo" style={{ marginBottom: '0.85rem' }}>Platform Architecture</span>
            <h2 style={{ fontSize: 'clamp(2rem, 4vw, 2.75rem)', fontWeight: 800, color: '#FFF', fontFamily: 'Outfit, sans-serif' }}>
              What We Provide to Modern Enterprise Teams
            </h2>
            <p style={{ color: '#94A3B8', fontSize: '1.05rem', maxWidth: '750px', margin: '0.75rem auto 0', lineHeight: 1.6 }}>
              A full-stack operating system designed to replace fragmented email chains, lost attachments, and manual spreadsheets with an autonomous, audited workflow.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '2rem' }}>
            {/* Pillar 1 */}
            <div className="glass-panel glass-panel-hover" style={{ padding: '2.25rem' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem' }}>
                <Layers size={26} color="#818CF8" />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF', marginBottom: '0.75rem' }}>
                1. Autonomous 8-Stage Procurement Workflow
              </h3>
              <p style={{ color: '#94A3B8', fontSize: '0.9rem', lineHeight: 1.65 }}>
                Coordinates everything from Purchase Requisition creation and vendor RFQ dispatch, to quotation OCR, PO issuance, Goods Receipt (GRN) verification, and 3-way automated matching without manual data re-entry.
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="glass-panel glass-panel-hover" style={{ padding: '2.25rem' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem' }}>
                <Scale size={26} color="#34D399" />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF', marginBottom: '0.75rem' }}>
                2. AI Quotation OCR & Decision Matrix
              </h3>
              <p style={{ color: '#94A3B8', fontSize: '0.9rem', lineHeight: 1.65 }}>
                Instantly parses unstandardized vendor PDF & Excel quotes into line-item tables. Our multi-criteria algorithm evaluates price, delivery lead time, warranty terms, and cash flow payment schedules with zero bias.
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="glass-panel glass-panel-hover" style={{ padding: '2.25rem' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(244, 63, 94, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem' }}>
                <Lock size={26} color="#FB7185" />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF', marginBottom: '0.75rem' }}>
                3. SHA-256 Cryptographic Tamper Defense
              </h3>
              <p style={{ color: '#94A3B8', fontSize: '0.9rem', lineHeight: 1.65 }}>
                Every uploaded quotation and vendor document is cryptographically fingerprinted with a SHA-256 hash at the exact second of submission, preventing retroactive alteration or quote tampering during audits.
              </p>
            </div>

            {/* Pillar 4 */}
            <div className="glass-panel glass-panel-hover" style={{ padding: '2.25rem' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem' }}>
                <ShieldAlert size={26} color="#FBBF24" />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF', marginBottom: '0.75rem' }}>
                4. Contract Risk & Clause Audit Studio
              </h3>
              <p style={{ color: '#94A3B8', fontSize: '0.9rem', lineHeight: 1.65 }}>
                AI scans contracts and MSAs to detect omissions of delay liquidated damages, uncapped indemnity clauses, ambiguous dispute jurisdictions, and missing SLA non-performance remedies.
              </p>
            </div>

            {/* Pillar 5 */}
            <div className="glass-panel glass-panel-hover" style={{ padding: '2.25rem' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(14, 165, 233, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem' }}>
                <TrendingUp size={26} color="#38BDF8" />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF', marginBottom: '0.75rem' }}>
                5. Spend Forecasting & Rogue Spend Guard
              </h3>
              <p style={{ color: '#94A3B8', fontSize: '0.9rem', lineHeight: 1.65 }}>
                Live analytics continuously monitor category burn rates, identify outlier purchase requests that exceed departmental historical medians, and project cash requirements 90 days out.
              </p>
            </div>

            {/* Pillar 6 */}
            <div className="glass-panel glass-panel-hover" style={{ padding: '2.25rem' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(168, 85, 247, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem' }}>
                <ShieldCheck size={26} color="#C084FC" />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF', marginBottom: '0.75rem' }}>
                6. Multi-Tenant Isolation & 14-Day Free Trial
              </h3>
              <p style={{ color: '#94A3B8', fontSize: '0.9rem', lineHeight: 1.65 }}>
                Strict multi-tenant architecture with tenant-scoped querysets, HTTP security headers, rate limiting, and zero cross-organization leakage, bundled with instant 14-day free startup trial onboarding.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. INTERACTIVE ROI & COST SAVINGS CALCULATOR */}
      <section id="roi-calculator" style={{ background: '#0F172A', padding: '6rem clamp(1.5rem, 5vw, 4rem)', borderTop: '1px solid #1E293B', borderBottom: '1px solid #1E293B' }}>
        <div style={{ maxWidth: '1150px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <span className="badge badge-emerald" style={{ marginBottom: '0.85rem' }}>Interactive Value Modeler</span>
            <h2 style={{ fontSize: 'clamp(2rem, 4vw, 2.75rem)', fontWeight: 800, color: '#FFF', fontFamily: 'Outfit, sans-serif' }}>
              Calculate Your Organization's Procurement ROI
            </h2>
            <p style={{ color: '#94A3B8', fontSize: '1.05rem', marginTop: '0.5rem' }}>
              Estimate how much time and money your procurement team will save every month.
            </p>
          </div>

          <div className="glass-panel" style={{ padding: '3rem', borderRadius: '20px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '3.5rem', alignItems: 'center' }}>
              
              {/* Sliders Input Column */}
              <div>
                <div style={{ marginBottom: '2.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <label style={{ fontSize: '0.95rem', fontWeight: 700, color: '#FFF' }}>Monthly Purchase Orders (POs)</label>
                    <span style={{ fontSize: '1.15rem', fontWeight: 800, color: '#34D399' }}>{poVolume} orders/mo</span>
                  </div>
                  <input 
                    type="range" 
                    min="10" 
                    max="600" 
                    step="10"
                    value={poVolume} 
                    onChange={(e) => setPoVolume(Number(e.target.value))}
                    style={{ width: '100%', accentColor: '#10B981', cursor: 'pointer', height: '6px' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748B', marginTop: '0.35rem' }}>
                    <span>10 orders</span>
                    <span>300 orders</span>
                    <span>600+ orders</span>
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <label style={{ fontSize: '0.95rem', fontWeight: 700, color: '#FFF' }}>Average PO Value (USD)</label>
                    <span style={{ fontSize: '1.15rem', fontWeight: 800, color: '#818CF8' }}>${avgPoValue.toLocaleString()}</span>
                  </div>
                  <input 
                    type="range" 
                    min="2000" 
                    max="75000" 
                    step="1000"
                    value={avgPoValue} 
                    onChange={(e) => setAvgPoValue(Number(e.target.value))}
                    style={{ width: '100%', accentColor: '#6366F1', cursor: 'pointer', height: '6px' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748B', marginTop: '0.35rem' }}>
                    <span>$2,000</span>
                    <span>$35,000</span>
                    <span>$75,000+</span>
                  </div>
                </div>
              </div>

              {/* Real-Time Calculated ROI Results */}
              <div style={{ 
                background: 'rgba(9, 13, 22, 0.8)', 
                padding: '2.5rem', 
                borderRadius: '16px', 
                border: '1px solid rgba(99, 102, 241, 0.3)' 
              }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#818CF8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Estimated Monthly Impact
                </div>

                <div style={{ margin: '1.5rem 0' }}>
                  <div style={{ fontSize: '0.85rem', color: '#94A3B8' }}>Direct Spend Savings</div>
                  <div style={{ fontSize: '2.75rem', fontWeight: 900, color: '#34D399', fontFamily: 'Outfit, sans-serif' }}>
                    ${costSavingsPerMonth.toLocaleString()}
                    <span style={{ fontSize: '1rem', color: '#94A3B8', fontWeight: 500 }}> / month</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#6EE7B7', marginTop: '0.2rem' }}>
                    ≈ ₹{(costSavingsPerMonth * 84).toLocaleString()} in AI negotiation & duplicate avoidance
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', paddingTop: '1.25rem', borderTop: '1px solid #1E293B' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Team Hours Saved</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#FFF' }}>{hoursSavedPerMonth} hrs/mo</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Cycle Compression</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#818CF8' }}>{cycleDaysCurrent}d ➔ {cycleDaysAutonomous}d</div>
                  </div>
                </div>

                <button 
                  className="btn btn-primary" 
                  style={{ width: '100%', marginTop: '2rem', justifyContent: 'center', padding: '0.85rem' }}
                  onClick={() => navigate('/login')}
                >
                  <span>Capture These Savings Now</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. SAAS PRICING & STARTUP TIERS */}
      <section id="pricing" style={{ padding: '6rem clamp(1.5rem, 5vw, 4rem)' }}>
        <div style={{ maxWidth: '1150px', margin: '0 auto', textAlign: 'center' }}>
          <span className="badge badge-indigo" style={{ marginBottom: '0.85rem' }}>Transparent SaaS Pricing</span>
          <h2 style={{ fontSize: 'clamp(2rem, 4vw, 2.75rem)', fontWeight: 800, color: '#FFF', fontFamily: 'Outfit, sans-serif' }}>
            Predictable Plans That Scale With Your Purchasing
          </h2>
          <p style={{ color: '#94A3B8', fontSize: '1.05rem', marginTop: '0.5rem', marginBottom: '2.5rem' }}>
            Every paid tier starts with an immediate 14-day free trial. No surprise fees.
          </p>

          {/* Billing Cycle Toggle */}
          <div style={{ display: 'inline-flex', alignItems: 'center', background: 'rgba(30, 41, 59, 0.7)', padding: '0.35rem', borderRadius: '12px', border: '1px solid #1E293B', marginBottom: '3.5rem' }}>
            <button 
              onClick={() => setBillingCycle('monthly')}
              style={{
                background: billingCycle === 'monthly' ? '#6366F1' : 'transparent',
                color: billingCycle === 'monthly' ? '#FFF' : '#94A3B8',
                border: 'none',
                padding: '0.5rem 1.25rem',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              Monthly Billing
            </button>
            <button 
              onClick={() => setBillingCycle('annual')}
              style={{
                background: billingCycle === 'annual' ? '#6366F1' : 'transparent',
                color: billingCycle === 'annual' ? '#FFF' : '#94A3B8',
                border: 'none',
                padding: '0.5rem 1.25rem',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                transition: 'all 0.2s'
              }}
            >
              <span>Annual Billing</span>
              <span style={{ background: '#10B981', color: '#FFF', fontSize: '0.65rem', padding: '0.15rem 0.45rem', borderRadius: '8px', fontWeight: 800 }}>
                SAVE 20%
              </span>
            </button>
          </div>

          {/* 3 Pricing Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', textAlign: 'left' }}>
            
            {/* Starter Tier */}
            <div className="glass-panel" style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderRadius: '20px' }}>
              <div>
                <span className="badge badge-indigo" style={{ marginBottom: '1rem' }}>Early Stage</span>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#FFF' }}>Starter</h3>
                <p style={{ color: '#94A3B8', fontSize: '0.85rem', marginTop: '0.35rem' }}>Ideal for growing startups streamlining their initial vendor spend.</p>

                <div style={{ margin: '1.75rem 0' }}>
                  <span style={{ fontSize: '3rem', fontWeight: 900, color: '#FFF', fontFamily: 'Outfit, sans-serif' }}>
                    {billingCycle === 'annual' ? '$79' : '$99'}
                  </span>
                  <span style={{ color: '#94A3B8', fontSize: '0.9rem' }}> / month</span>
                </div>

                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.9rem', color: '#CBD5E1' }}>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#10B981" /> Up to 25 Purchase Requisitions / mo
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#10B981" /> 10 AI Quote Matrix Comparisons / mo
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#10B981" /> SHA-256 PDF Tamper Verification
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#10B981" /> Vendor Master Directory
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#10B981" /> Standard Email Support
                  </li>
                </ul>
              </div>

              <button 
                className="btn btn-secondary" 
                style={{ marginTop: '2.5rem', width: '100%', justifyContent: 'center', padding: '0.85rem' }} 
                onClick={() => navigate('/login')}
              >
                Get Started
              </button>
            </div>

            {/* Growth Tier (Highlighted) */}
            <div className="glass-panel" style={{ 
              padding: '2.5rem', 
              display: 'flex', 
              flexDirection: 'column', 
              justifyContent: 'space-between', 
              borderRadius: '20px',
              border: '2px solid #6366F1',
              boxShadow: '0 0 35px rgba(99, 102, 241, 0.3)',
              position: 'relative'
            }}>
              <div style={{ 
                position: 'absolute', 
                top: '-13px', 
                right: '25px', 
                background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)', 
                color: '#FFF', 
                fontSize: '0.72rem', 
                fontWeight: 800, 
                padding: '0.25rem 0.85rem', 
                borderRadius: '12px',
                boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)'
              }}>
                MOST POPULAR • 14-DAY TRIAL
              </div>

              <div>
                <span className="badge badge-emerald" style={{ marginBottom: '1rem' }}>High Growth Teams</span>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#FFF' }}>Growth SaaS</h3>
                <p style={{ color: '#94A3B8', fontSize: '0.85rem', marginTop: '0.35rem' }}>Complete autonomous 8-stage cycle for high-volume purchasing.</p>

                <div style={{ margin: '1.75rem 0' }}>
                  <span style={{ fontSize: '3rem', fontWeight: 900, color: '#818CF8', fontFamily: 'Outfit, sans-serif' }}>
                    {billingCycle === 'annual' ? '$239' : '$299'}
                  </span>
                  <span style={{ color: '#94A3B8', fontSize: '0.9rem' }}> / month</span>
                </div>

                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.9rem', color: '#F8FAFC' }}>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#34D399" /> Unlimited Purchase Requisitions & RFQs
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#34D399" /> Unlimited AI Quote Comparisons & OCR
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#34D399" /> Full Contract Risk Audit Studio
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#34D399" /> Automated 3-Way Reconciliation
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#34D399" /> Up to 15 Dedicated Team Seats
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#34D399" /> Immutable Security Audit Ledger
                  </li>
                </ul>
              </div>

              <button 
                className="btn btn-primary" 
                style={{ marginTop: '2.5rem', width: '100%', justifyContent: 'center', padding: '0.85rem' }} 
                onClick={() => navigate('/login')}
              >
                <span>Start 14-Day Free Trial</span>
                <ArrowRight size={16} />
              </button>
            </div>

            {/* Enterprise Tier */}
            <div className="glass-panel" style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderRadius: '20px' }}>
              <div>
                <span className="badge badge-amber" style={{ marginBottom: '1rem' }}>Global Enterprise</span>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#FFF' }}>Enterprise</h3>
                <p style={{ color: '#94A3B8', fontSize: '0.85rem', marginTop: '0.35rem' }}>Dedicated cloud tenancy with ERP connectors and 24/7 dedicated support.</p>

                <div style={{ margin: '1.75rem 0' }}>
                  <span style={{ fontSize: '3rem', fontWeight: 900, color: '#FFF', fontFamily: 'Outfit, sans-serif' }}>
                    {billingCycle === 'annual' ? '$639' : '$799'}
                  </span>
                  <span style={{ color: '#94A3B8', fontSize: '0.9rem' }}> / month</span>
                </div>

                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.9rem', color: '#CBD5E1' }}>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#10B981" /> Everything in Growth Tier
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#10B981" /> Two-Way SAP, Oracle & NetSuite Sync
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#10B981" /> Dedicated Multi-Tenant Data Silo
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#10B981" /> Custom Approval Matrix Hierarchy
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#10B981" /> 99.98% High-Availability SLA
                  </li>
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Check size={16} color="#10B981" /> Dedicated Enterprise Solutions Architect
                  </li>
                </ul>
              </div>

              <button 
                className="btn btn-secondary" 
                style={{ marginTop: '2.5rem', width: '100%', justifyContent: 'center', padding: '0.85rem' }} 
                onClick={() => navigate('/login')}
              >
                Contact Enterprise Sales
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FREQUENTLY ASKED QUESTIONS (FAQ) */}
      <section id="faqs" style={{ background: '#0F172A', padding: '6rem clamp(1.5rem, 5vw, 4rem)', borderTop: '1px solid #1E293B' }}>
        <div style={{ maxWidth: '850px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <span className="badge badge-indigo" style={{ marginBottom: '0.85rem' }}>Common Inquiries</span>
            <h2 style={{ fontSize: 'clamp(2rem, 4vw, 2.75rem)', fontWeight: 800, color: '#FFF', fontFamily: 'Outfit, sans-serif' }}>
              Frequently Asked Questions
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {faqs.map((faq, index) => {
              const isExpanded = expandedFaq === index;
              return (
                <div 
                  key={index}
                  onClick={() => setExpandedFaq(isExpanded ? null : index)}
                  className="glass-panel"
                  style={{
                    padding: '1.5rem 1.75rem',
                    cursor: 'pointer',
                    borderRadius: '14px',
                    border: `1px solid ${isExpanded ? '#6366F1' : '#1E293B'}`,
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: isExpanded ? '#FFF' : '#E2E8F0' }}>
                      {faq.q}
                    </h4>
                    <div style={{ color: isExpanded ? '#818CF8' : '#64748B' }}>
                      {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </div>
                  </div>

                  {isExpanded && (
                    <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#94A3B8', lineHeight: 1.65, borderTop: '1px solid #1E293B', paddingTop: '1rem' }}>
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. FINAL HIGH-CONVERTING CTA BANNER */}
      <section style={{ padding: '6rem clamp(1.5rem, 5vw, 4rem)', textAlign: 'center', position: 'relative' }}>
        <div className="glass-panel" style={{
          maxWidth: '1000px',
          margin: '0 auto',
          padding: '4rem 2rem',
          borderRadius: '24px',
          border: '1px solid rgba(99, 102, 241, 0.4)',
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.85) 100%)',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.8)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '400px',
            height: '250px',
            background: 'radial-gradient(circle, rgba(99, 102, 241, 0.3) 0%, transparent 70%)',
            filter: 'blur(50px)',
            pointerEvents: 'none'
          }}></div>

          <span className="badge badge-emerald" style={{ marginBottom: '1.25rem' }}>
            Instant Cloud Activation
          </span>
          <h2 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 900, color: '#FFF', fontFamily: 'Outfit, sans-serif', maxWidth: '750px', margin: '0 auto 1.25rem' }}>
            Ready to Run Autonomous AI Procurement?
          </h2>
          <p style={{ color: '#94A3B8', fontSize: '1.05rem', maxWidth: '650px', margin: '0 auto 2.5rem', lineHeight: 1.6 }}>
            Join forward-thinking enterprise procurement and finance teams saving 85% of their cycle times with ProcureAI Copilot.
          </p>

          <div style={{ display: 'flex', gap: '1.25rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button 
              className="btn btn-primary" 
              style={{ padding: '0.95rem 2.5rem', fontSize: '1.05rem', borderRadius: '12px' }}
              onClick={() => navigate('/login')}
            >
              <span>Start 14-Day Free Growth Trial</span>
              <ArrowRight size={20} />
            </button>
            <button 
              className="btn btn-secondary" 
              style={{ padding: '0.95rem 2.5rem', fontSize: '1.05rem', borderRadius: '12px' }}
              onClick={() => navigate('/login')}
            >
              <span>Explore Live Sandbox</span>
            </button>
          </div>
        </div>
      </section>

      {/* 10. GLOBAL MARKETING FOOTER */}
      <footer style={{ borderTop: '1px solid #1E293B', padding: '3.5rem clamp(1.5rem, 5vw, 4rem)', background: '#090D16', color: '#64748B', fontSize: '0.85rem' }}>
        <div style={{ maxWidth: '1150px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={18} color="#FFF" />
            </div>
            <div>
              <span style={{ fontWeight: 800, color: '#FFF', fontFamily: 'Outfit, sans-serif' }}>ProcureAI Copilot</span>
              <div style={{ fontSize: '0.75rem', color: '#64748B' }}>© 2026 ProcureAI Inc. All rights reserved.</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '2rem', fontWeight: 600 }}>
            <span style={{ cursor: 'pointer', color: '#94A3B8' }} onClick={() => navigate('/landing')}>Landing Home</span>
            <span style={{ cursor: 'pointer', color: '#94A3B8' }} onClick={() => navigate('/login')}>Sign In / Register</span>
            <span style={{ cursor: 'pointer', color: '#94A3B8' }} onClick={() => navigate('/ai-quote-comparison')}>AI Quote Engine</span>
            <span style={{ cursor: 'pointer', color: '#94A3B8' }} onClick={() => navigate('/')}>Application Shell</span>
          </div>
        </div>
      </footer>

    </div>
  );
};
