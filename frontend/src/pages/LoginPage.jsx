import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
  Sparkles, 
  Mail, 
  Lock, 
  Building2, 
  ArrowRight, 
  UserCheck, 
  CheckCircle2, 
  ShieldCheck, 
  AlertCircle,
  Eye,
  EyeOff,
  Zap
} from 'lucide-react';

export const LoginPage = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [formData, setFormData] = useState({
    email: 'admin@apexprocure.com',
    password: 'admin123',
    first_name: 'Sreerag',
    last_name: 'Manager',
    company_name: 'Apex Global Procurement',
    role: 'ADMIN',
    phone: '+91 98765 43210'
  });

  const handleQuickDemoFill = (type) => {
    setErrorMessage('');
    if (type === 'admin') {
      setIsRegister(false);
      setFormData({
        ...formData,
        email: 'admin@apexprocure.com',
        password: 'admin123',
        company_name: 'Apex Global Procurement'
      });
    } else if (type === 'new_startup') {
      setIsRegister(true);
      const randomId = Math.floor(1000 + Math.random() * 9000);
      setFormData({
        email: `founder${randomId}@hyperion-ai.com`,
        password: 'StartupPassword123!',
        first_name: 'Dev',
        last_name: 'Founder',
        company_name: `Hyperion Labs ${randomId}`,
        role: 'ADMIN',
        phone: '+91 98765 43210'
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      if (isRegister) {
        await register(formData);
      } else {
        await login({
          email: formData.email,
          password: formData.password
        });
      }
      navigate('/');
    } catch (err) {
      setErrorMessage(err.message || 'Authentication error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#090D16',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background Ambient Glows */}
      <div style={{
        position: 'absolute',
        top: '20%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '600px',
        height: '350px',
        background: 'radial-gradient(circle, rgba(99, 102, 241, 0.28) 0%, rgba(16, 185, 129, 0.12) 50%, transparent 70%)',
        filter: 'blur(70px)',
        pointerEvents: 'none'
      }}></div>

      <div className="glass-panel" style={{
        width: '100%',
        maxWidth: isRegister ? '520px' : '460px',
        padding: '2.5rem',
        border: '1px solid rgba(99, 102, 241, 0.35)',
        borderRadius: '20px',
        boxShadow: '0 25px 60px -12px rgba(0, 0, 0, 0.8)',
        position: 'relative',
        zIndex: 10,
        background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(10, 15, 29, 0.95) 100%)',
        transition: 'all 0.3s ease'
      }}>
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{
            width: '52px',
            height: '52px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 50%, #EC4899 100%)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 20px rgba(99, 102, 241, 0.5)',
            marginBottom: '0.85rem'
          }}>
            <Sparkles size={26} color="#FFF" />
          </div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 900, color: '#FFF', letterSpacing: '-0.02em' }}>
            {isRegister ? 'Start 14-Day Free Trial' : 'Sign In to ProcureAI'}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', marginTop: '0.3rem' }}>
            {isRegister ? 'Set up your isolated company workspace in 30 seconds' : 'Enterprise Autonomous Procurement & Spend Intelligence'}
          </p>
        </div>

        {/* Quick Demo Pre-fill Selector */}
        <div style={{
          padding: '0.85rem 1rem',
          background: 'rgba(99, 102, 241, 0.08)',
          borderRadius: '10px',
          border: '1px solid rgba(99, 102, 241, 0.25)',
          marginBottom: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#818CF8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              ⚡ 1-Click Sandbox Presets
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => handleQuickDemoFill('admin')}
              style={{
                background: !isRegister ? 'rgba(99, 102, 241, 0.25)' : 'rgba(15, 23, 42, 0.8)',
                border: !isRegister ? '1px solid #6366F1' : '1px solid #334155',
                color: '#FFF',
                borderRadius: '6px',
                padding: '0.4rem 0.6rem',
                fontSize: '0.75rem',
                cursor: 'pointer',
                fontWeight: 600,
                textAlign: 'left'
              }}
            >
              Demo Admin (Apex)
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemoFill('new_startup')}
              style={{
                background: isRegister ? 'rgba(16, 185, 129, 0.25)' : 'rgba(15, 23, 42, 0.8)',
                border: isRegister ? '1px solid #10B981' : '1px solid #334155',
                color: '#FFF',
                borderRadius: '6px',
                padding: '0.4rem 0.6rem',
                fontSize: '0.75rem',
                cursor: 'pointer',
                fontWeight: 600,
                textAlign: 'left'
              }}
            >
              New Startup Trial ✨
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            borderRadius: '8px',
            padding: '0.75rem 1rem',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            color: '#F87171',
            fontSize: '0.82rem'
          }}>
            <AlertCircle size={16} />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Building2 size={14} color="#818CF8" /> Company / Organization Name
                </label>
                <input 
                  type="text" 
                  required 
                  value={formData.company_name}
                  onChange={(e) => setFormData({...formData, company_name: e.target.value})}
                  className="form-input" 
                  placeholder="e.g. Hyperion Aerospace Labs" 
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input 
                    type="text" 
                    required 
                    value={formData.first_name}
                    onChange={(e) => setFormData({...formData, first_name: e.target.value})}
                    className="form-input" 
                    placeholder="Jane" 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input 
                    type="text" 
                    required 
                    value={formData.last_name}
                    onChange={(e) => setFormData({...formData, last_name: e.target.value})}
                    className="form-input" 
                    placeholder="Doe" 
                  />
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Mail size={14} color="#818CF8" /> Work Email Address
            </label>
            <input 
              type="email" 
              required 
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              className="form-input" 
              placeholder="name@company.com" 
            />
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Lock size={14} color="#818CF8" /> Password
            </label>
            <div style={{ position: 'relative' }}>
              <input 
                type={showPassword ? 'text' : 'password'} 
                required 
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                className="form-input" 
                placeholder="••••••••" 
                style={{ paddingRight: '40px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-dim)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {isRegister && (
              <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '0.25rem', display: 'block' }}>
                Must be at least 8 characters with letters & numbers.
              </span>
            )}
          </div>

          {isRegister && (
            <div className="form-group">
              <label className="form-label">Procurement Role</label>
              <select 
                value={formData.role} 
                onChange={(e) => setFormData({...formData, role: e.target.value})}
                className="form-select"
              >
                <option value="ADMIN">System Administrator & Company Owner</option>
                <option value="PROCUREMENT_MANAGER">Procurement Officer / Manager</option>
                <option value="FINANCE">Finance Director / Budget Approver</option>
              </select>
            </div>
          )}

          {isRegister && (
            <div style={{
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              borderRadius: '8px',
              padding: '0.65rem 0.85rem',
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.75rem',
              color: '#34D399'
            }}>
              <Zap size={14} color="#10B981" />
              <span>Includes 14-day Growth plan, policy auto-approval tiers, and multi-tenant isolation.</span>
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="btn btn-primary" 
            style={{ 
              width: '100%', 
              justifyContent: 'center', 
              padding: '0.85rem', 
              fontSize: '0.95rem',
              fontWeight: 800,
              background: isRegister ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)' : 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
              boxShadow: isRegister ? '0 0 20px rgba(16, 185, 129, 0.4)' : '0 0 20px rgba(99, 102, 241, 0.4)',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1
            }}
          >
            {loading ? 'Authenticating...' : isRegister ? 'Launch Company Account' : 'Sign In to Dashboard'}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        {/* Toggle between Login and Register */}
        <div style={{ textAlign: 'center', marginTop: '1.5rem', borderTop: '1px solid #1E293B', paddingTop: '1.25rem' }}>
          {isRegister ? (
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Already have a corporate account?{' '}
              <button 
                type="button" 
                onClick={() => { setIsRegister(false); setErrorMessage(''); }}
                style={{ background: 'transparent', border: 'none', color: '#818CF8', fontWeight: 700, cursor: 'pointer', padding: 0 }}
              >
                Sign In
              </button>
            </span>
          ) : (
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Don't have a company workspace?{' '}
              <button 
                type="button" 
                onClick={() => { setIsRegister(true); setErrorMessage(''); }}
                style={{ background: 'transparent', border: 'none', color: '#34D399', fontWeight: 700, cursor: 'pointer', padding: 0 }}
              >
                Start Free 14-Day Trial
              </button>
            </span>
          )}

          <div style={{ marginTop: '1.25rem' }}>
            <button
              type="button"
              onClick={() => navigate('/landing')}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#64748B',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                transition: 'color 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#94A3B8'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#64748B'}
            >
              <span>← Back to Landing Page & Platform Overview</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
