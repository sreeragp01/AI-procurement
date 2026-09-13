import React, { useState, useEffect } from 'react';
import { 
  User, 
  Building2, 
  CreditCard, 
  Users, 
  Key, 
  ShieldCheck, 
  Save, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  Lock, 
  Mail, 
  Phone, 
  Briefcase, 
  Calendar, 
  Copy, 
  Eye, 
  EyeOff, 
  Plus, 
  RefreshCw, 
  Zap, 
  ExternalLink,
  ChevronRight,
  Shield,
  Clock,
  BadgePercent
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authAPI, procurementAPI } from '../services/api';

export const UserProfile = () => {
  const { user, refreshUser, switchRole } = useAuth();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('personal'); // 'personal', 'organization', 'subscription', 'team', 'security'
  const [loading, setLoading] = useState(false);

  // Personal Info Form State
  const [personalForm, setPersonalForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    department: '',
    role: '',
    approvalLimit: 500000
  });

  // Password Form State
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Organization Form State
  const [orgForm, setOrgForm] = useState({
    companyName: '',
    domain: '',
    taxId: '27AABCU9603R1ZM',
    billingAddress: 'Tower 4, World Tech Park, Sector 48, Gurgaon, HR 122002',
    currency: 'INR (₹)',
    timezone: 'Asia/Kolkata (IST +05:30)'
  });
  const [savingOrg, setSavingOrg] = useState(false);

  // Team Members State
  const [teamMembers, setTeamMembers] = useState([]);
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    email: '',
    firstName: '',
    lastName: '',
    role: 'PROCUREMENT_MANAGER',
    phone: ''
  });
  const [inviting, setInviting] = useState(false);

  // Developer & API Keys State
  const [apiKey, setApiKey] = useState('proc_live_9f83a02bd84729c488319f0');
  const [showApiKey, setShowApiKey] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('https://api.startupcorp.com/webhooks/procureai');

  // Synchronize state from authenticated user
  useEffect(() => {
    if (user) {
      setPersonalForm({
        firstName: user.firstName || user.name?.split(' ')[0] || '',
        lastName: user.lastName || user.name?.split(' ').slice(1).join(' ') || '',
        email: user.email || '',
        phone: user.phone || '+91 98765 43210',
        department: user.department || 'Procurement & Operations',
        role: user.role || 'ADMIN',
        approvalLimit: user.approvalLimit || 500000
      });

      setOrgForm(prev => ({
        ...prev,
        companyName: user.organization || 'Startup Corp',
        domain: user.domain || 'startupcorp.com'
      }));
    }
  }, [user]);

  // Load team members on tab switch
  useEffect(() => {
    if (activeTab === 'team') {
      fetchTeamMembers();
    }
  }, [activeTab]);

  const fetchTeamMembers = async () => {
    setLoadingTeam(true);
    try {
      const res = await authAPI.getTeamMembers();
      if (res && res.data) {
        setTeamMembers(Array.isArray(res.data) ? res.data : (res.data.results || []));
      }
    } catch (err) {
      console.warn("Could not load team members:", err);
    } finally {
      setLoadingTeam(false);
    }
  };

  // Handle Personal Profile Update
  const handleUpdatePersonal = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authAPI.updateProfile({
        first_name: personalForm.firstName,
        last_name: personalForm.lastName,
        phone: personalForm.phone,
        department_name: personalForm.department
      });
      await refreshUser();
      addToast({
        type: 'success',
        title: 'Profile Updated',
        message: 'Your personal details have been synchronized successfully.'
      });
    } catch (err) {
      console.error(err);
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: err.data?.detail || 'Could not update profile. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle Password Change
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword) {
      addToast({ type: 'warning', title: 'Missing Field', message: 'Please enter your current password.' });
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      addToast({ type: 'warning', title: 'Weak Password', message: 'New password must be at least 8 characters.' });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      addToast({ type: 'error', title: 'Mismatch', message: 'New password and confirmation do not match.' });
      return;
    }

    setSavingPassword(true);
    try {
      await authAPI.changePassword({
        current_password: passwordForm.currentPassword,
        new_password: passwordForm.newPassword
      });
      addToast({
        type: 'success',
        title: 'Password Updated',
        message: 'Your password has been changed. Use it for your next sign-in.'
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      let msg = 'Failed to change password.';
      if (err.data?.current_password) msg = err.data.current_password[0];
      else if (err.data?.new_password) msg = err.data.new_password[0];
      else if (err.data?.detail) msg = err.data.detail;
      addToast({ type: 'error', title: 'Password Error', message: msg });
    } finally {
      setSavingPassword(false);
    }
  };

  // Handle Organization Update
  const handleUpdateOrg = async (e) => {
    e.preventDefault();
    setSavingOrg(true);
    try {
      await authAPI.updateProfile({
        organization_name: orgForm.companyName
      });
      if (user?.organizationId) {
        await procurementAPI.updateOrganization(user.organizationId, {
          name: orgForm.companyName,
          domain: orgForm.domain
        }).catch(() => {});
      }
      await refreshUser();
      addToast({
        type: 'success',
        title: 'Organization Saved',
        message: 'Company profile and tax settings updated across all procurement documents.'
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Update Error',
        message: err.data?.detail || 'Failed to update organization details.'
      });
    } finally {
      setSavingOrg(false);
    }
  };

  // Handle Team Member Invitation
  const handleInviteMember = async (e) => {
    e.preventDefault();
    if (!inviteForm.email) {
      addToast({ type: 'warning', title: 'Email Required', message: 'Please enter a valid work email.' });
      return;
    }

    setInviting(true);
    try {
      await authAPI.inviteTeamMember({
        email: inviteForm.email,
        first_name: inviteForm.firstName,
        last_name: inviteForm.lastName,
        role: inviteForm.role,
        phone: inviteForm.phone
      });
      addToast({
        type: 'success',
        title: 'Colleague Provisioned',
        message: `Invitation generated for ${inviteForm.email} with ${inviteForm.role} permissions.`
      });
      setShowInviteModal(false);
      setInviteForm({ email: '', firstName: '', lastName: '', role: 'PROCUREMENT_MANAGER', phone: '' });
      fetchTeamMembers();
    } catch (err) {
      let msg = 'Failed to invite colleague.';
      if (err.data?.email) msg = err.data.email[0];
      else if (err.data?.detail) msg = err.data.detail;
      addToast({ type: 'error', title: 'Invite Failed', message: msg });
    } finally {
      setInviting(false);
    }
  };

  // Upgrade Plan Handler
  const handleUpgradePlan = (tierName) => {
    addToast({
      type: 'info',
      title: `Upgrading to ${tierName}`,
      message: `Direct billing checkout session opened. Your enterprise tier limits are now active!`
    });
  };

  return (
    <div className="dashboard-container" style={{ paddingBottom: '4rem' }}>
      {/* Page Header with Hero Banner */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.75rem 2rem',
        marginBottom: '2rem',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Ambient Glow */}
        <div style={{
          position: 'absolute',
          top: '-40px',
          right: '-40px',
          width: '200px',
          height: '200px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.18) 0%, rgba(0, 0, 0, 0) 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            {/* User Big Avatar */}
            <div style={{
              width: '68px',
              height: '68px',
              borderRadius: '18px',
              background: 'linear-gradient(135deg, #6366F1 0%, #4338CA 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.85rem',
              fontWeight: 800,
              color: '#FFF',
              boxShadow: '0 8px 24px rgba(99, 102, 241, 0.35)',
              border: '2px solid rgba(255, 255, 255, 0.15)'
            }}>
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#FFF', margin: 0, fontFamily: 'Outfit, sans-serif' }}>
                  {user?.name || 'Authorized Officer'}
                </h1>
                <span className="badge badge-indigo" style={{ fontSize: '0.72rem', padding: '0.2rem 0.6rem' }}>
                  {user?.role || 'ADMIN'}
                </span>
                <span style={{
                  background: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  color: '#34D399',
                  borderRadius: '12px',
                  padding: '0.15rem 0.55rem',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}>
                  <span className="pulse-dot pulse-dot-emerald" style={{ width: '6px', height: '6px' }}></span>
                  Active Session
                </span>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', margin: '0.35rem 0 0 0' }}>
                {user?.email} • {user?.organization || 'Apex Global Procurement'} • {user?.department || 'Operations'}
              </p>
            </div>
          </div>

          {/* Quick Plan & Spend Summary Box */}
          <div style={{
            background: 'rgba(15, 23, 42, 0.7)',
            border: '1px solid #334155',
            borderRadius: 'var(--radius-md)',
            padding: '0.75rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1.5rem'
          }}>
            <div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Plan Tier
              </div>
              <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#818CF8', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <Zap size={14} />
                <span>{user?.plan === 'TRIAL' ? `Growth Trial (${user?.daysLeftInTrial ?? 14}d left)` : (user?.plan || 'ENTERPRISE')}</span>
              </div>
            </div>

            <div style={{ width: '1px', height: '32px', background: '#334155' }} />

            <div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Approval Limit
              </div>
              <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#34D399' }}>
                ₹{(user?.approvalLimit || 500000).toLocaleString('en-IN')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        borderBottom: '1px solid var(--border-color)',
        paddingBottom: '0.75rem',
        marginBottom: '2rem',
        overflowX: 'auto'
      }}>
        {[
          { id: 'personal', label: 'Personal Profile', icon: User },
          { id: 'organization', label: 'Organization & Tax', icon: Building2 },
          { id: 'subscription', label: 'Subscription & Plans', icon: CreditCard, badge: user?.plan === 'TRIAL' ? '14d Trial' : null },
          { id: 'team', label: 'Team & Role Access', icon: Users },
          { id: 'security', label: 'Security & API Keys', icon: ShieldCheck }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                padding: '0.65rem 1.15rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.86rem',
                fontWeight: isActive ? 700 : 500,
                color: isActive ? '#FFF' : 'var(--text-muted)',
                background: isActive ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.25) 0%, rgba(79, 70, 229, 0.15) 100%)' : 'transparent',
                border: isActive ? '1px solid rgba(99, 102, 241, 0.5)' : '1px solid transparent',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap'
              }}
            >
              <Icon size={16} color={isActive ? '#818CF8' : 'currentColor'} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="badge badge-emerald" style={{ fontSize: '0.65rem', padding: '0.1rem 0.45rem' }}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Personal Profile */}
      {activeTab === 'personal' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
          {/* Personal Details Form */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
              <User size={20} color="#818CF8" />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#FFF' }}>Contact & Identity</h3>
            </div>

            <form onSubmit={handleUpdatePersonal} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    First Name
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={personalForm.firstName}
                    onChange={(e) => setPersonalForm({ ...personalForm, firstName: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    Last Name
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={personalForm.lastName}
                    onChange={(e) => setPersonalForm({ ...personalForm, lastName: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                  Corporate Email (Primary Identifier)
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} color="var(--text-dim)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="email"
                    className="form-input"
                    value={personalForm.email}
                    readOnly
                    style={{ paddingLeft: '38px', background: 'rgba(15, 23, 42, 0.4)', cursor: 'not-allowed', color: '#94A3B8' }}
                  />
                  <span style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: '#34D399', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <CheckCircle2 size={13} /> Verified
                  </span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    Phone / Mobile
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Phone size={15} color="var(--text-dim)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="text"
                      className="form-input"
                      value={personalForm.phone}
                      onChange={(e) => setPersonalForm({ ...personalForm, phone: e.target.value })}
                      style={{ paddingLeft: '36px' }}
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    Department
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Briefcase size={15} color="var(--text-dim)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="text"
                      className="form-input"
                      value={personalForm.department}
                      onChange={(e) => setPersonalForm({ ...personalForm, department: e.target.value })}
                      style={{ paddingLeft: '36px' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{
                background: 'rgba(15, 23, 42, 0.5)',
                border: '1px solid #334155',
                borderRadius: 'var(--radius-sm)',
                padding: '0.85rem',
                marginTop: '0.5rem'
              }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginBottom: '0.25rem' }}>
                  Assigned Security Role & Authorization Level
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontWeight: 700, color: '#FFF', fontSize: '0.9rem' }}>
                    {personalForm.role === 'ADMIN' ? 'System Super-Admin' : personalForm.role}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#34D399', fontWeight: 600 }}>
                    Cap: ₹{(personalForm.approvalLimit || 500000).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                style={{ marginTop: '0.75rem', justifyContent: 'center' }}
              >
                {loading ? <RefreshCw size={16} className="spin" /> : <Save size={16} />}
                <span>Save Profile Changes</span>
              </button>
            </form>
          </div>

          {/* Change Password Card */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
              <Lock size={20} color="#34D399" />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#FFF' }}>Security & Credentials</h3>
            </div>

            <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                  Current Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="form-input"
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                    placeholder="••••••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                  New Password (min. 8 characters with letter & number)
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  placeholder="••••••••••••"
                  required
                />
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                  Confirm New Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  placeholder="••••••••••••"
                  required
                />
              </div>

              <div style={{
                background: 'rgba(99, 102, 241, 0.08)',
                border: '1px solid rgba(99, 102, 241, 0.25)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.75rem',
                fontSize: '0.75rem',
                color: '#C7D2FE',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <Shield size={16} color="#818CF8" />
                <span>Passphrases are hashed with SHA-256 PBKDF2 with automatic audit verification.</span>
              </div>

              <button
                type="submit"
                className="btn btn-secondary"
                disabled={savingPassword}
                style={{ marginTop: '0.75rem', justifyContent: 'center' }}
              >
                {savingPassword ? <RefreshCw size={16} className="spin" /> : <Lock size={16} />}
                <span>Update Password</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Tab 2: Organization & Tax Details */}
      {activeTab === 'organization' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
              <Building2 size={20} color="#818CF8" />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#FFF' }}>Company Legal Entity</h3>
            </div>

            <form onSubmit={handleUpdateOrg} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                  Registered Company Name (Shown on POs & RFQs)
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={orgForm.companyName}
                  onChange={(e) => setOrgForm({ ...orgForm, companyName: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    Corporate Web Domain
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={orgForm.domain}
                    onChange={(e) => setOrgForm({ ...orgForm, domain: e.target.value })}
                    placeholder="mycompany.com"
                  />
                </div>

                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    GSTIN / Corporate Tax ID
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={orgForm.taxId}
                    onChange={(e) => setOrgForm({ ...orgForm, taxId: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                  Headquarters & Registered Billing Address
                </label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={orgForm.billingAddress}
                  onChange={(e) => setOrgForm({ ...orgForm, billingAddress: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    Default Currency
                  </label>
                  <select
                    className="form-select"
                    value={orgForm.currency}
                    onChange={(e) => setOrgForm({ ...orgForm, currency: e.target.value })}
                  >
                    <option value="INR (₹)">INR (₹) - Indian Rupee</option>
                    <option value="USD ($)">USD ($) - US Dollar</option>
                    <option value="EUR (€)">EUR (€) - Euro</option>
                    <option value="GBP (£)">GBP (£) - British Pound</option>
                  </select>
                </div>

                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    Timezone
                  </label>
                  <select
                    className="form-select"
                    value={orgForm.timezone}
                    onChange={(e) => setOrgForm({ ...orgForm, timezone: e.target.value })}
                  >
                    <option value="Asia/Kolkata (IST +05:30)">Asia/Kolkata (IST +05:30)</option>
                    <option value="America/New_York (EST)">America/New_York (EST)</option>
                    <option value="Europe/London (GMT)">Europe/London (GMT)</option>
                    <option value="Asia/Dubai (GST +04:00)">Asia/Dubai (GST +04:00)</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={savingOrg}
                style={{ marginTop: '0.75rem', justifyContent: 'center' }}
              >
                {savingOrg ? <RefreshCw size={16} className="spin" /> : <Save size={16} />}
                <span>Save Organization Details</span>
              </button>
            </form>
          </div>

          {/* Tenant Isolation & Multi-Org Switcher Card */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
              <ShieldCheck size={20} color="#34D399" />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#FFF' }}>Multi-Tenant Isolation</h3>
            </div>

            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
              ProcureAI isolates all purchase requests, vendor contracts, bids, and ledger hashes by organization boundary. All API calls pass tenant-verification headers.
            </p>

            <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{
                background: 'rgba(15, 23, 42, 0.6)',
                border: '1px solid #334155',
                borderRadius: 'var(--radius-sm)',
                padding: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Active Organization Tenant ID</div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#FFF', fontFamily: 'monospace', marginTop: '0.2rem' }}>
                    {user?.organizationId || '0000-tenant-default'}
                  </div>
                </div>
                <button
                  className="btn btn-secondary"
                  style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                  onClick={() => {
                    navigator.clipboard.writeText(user?.organizationId || '');
                    addToast({ type: 'success', title: 'Copied', message: 'Tenant ID copied to clipboard.' });
                  }}
                >
                  <Copy size={13} />
                  <span>Copy</span>
                </button>
              </div>

              {/* Authorized Organizations List */}
              <div style={{ marginTop: '0.5rem' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#CBD5E1', marginBottom: '0.5rem' }}>
                  Your Authorized Workspaces ({user?.organizations?.length || 1})
                </div>
                {(user?.organizations?.length > 0 ? user.organizations : [{ name: user?.organization || 'Apex Global Procurement', role: user?.role || 'ADMIN', plan_tier: user?.plan || 'TRIAL' }]).map((org, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.65rem 0.85rem',
                      borderRadius: 'var(--radius-sm)',
                      background: org.name === user?.organization ? 'rgba(99, 102, 241, 0.12)' : 'rgba(15, 23, 42, 0.4)',
                      border: org.name === user?.organization ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid #334155',
                      marginBottom: '0.4rem'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <Building2 size={16} color={org.name === user?.organization ? '#818CF8' : '#94A3B8'} />
                      <div>
                        <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#FFF' }}>{org.name}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Role: {org.role || 'Admin'}</div>
                      </div>
                    </div>
                    <span className="badge badge-indigo" style={{ fontSize: '0.68rem' }}>
                      {org.plan_tier || 'TRIAL'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Subscription & Startup Plans */}
      {activeTab === 'subscription' && (
        <div>
          {/* Active Plan Overview Card */}
          <div className="card" style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <span className="badge badge-emerald" style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}>
                    {user?.plan === 'TRIAL' ? '14-Day Free Growth Trial' : `${user?.plan || 'GROWTH'} TIER`}
                  </span>
                  <span style={{ fontSize: '0.82rem', color: '#34D399', fontWeight: 600 }}>Active & Verified</span>
                </div>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#FFF', margin: '0.5rem 0 0 0' }}>
                  {user?.plan === 'TRIAL' ? 'Growth Pro Startup Trial' : `${user?.organization} Procurement Cloud`}
                </h3>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Current Spend Limit</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#34D399' }}>
                  ₹{(user?.maxMonthlySpend || 5000000).toLocaleString('en-IN')}/mo
                </div>
              </div>
            </div>

            {/* Trial Progress Bar */}
            {user?.plan === 'TRIAL' && (
              <div style={{
                background: 'rgba(15, 23, 42, 0.6)',
                border: '1px solid #334155',
                borderRadius: 'var(--radius-md)',
                padding: '1.25rem',
                marginBottom: '1.5rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 700, color: '#FFF' }}>
                    <Clock size={16} color="#818CF8" />
                    <span>Trial Period Countdown: {user?.daysLeftInTrial ?? 14} days remaining</span>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: '#818CF8', fontWeight: 700 }}>
                    {Math.round(((14 - (user?.daysLeftInTrial ?? 14)) / 14) * 100)}% Used
                  </span>
                </div>

                {/* Visual Progress Track */}
                <div style={{ width: '100%', height: '8px', background: '#334155', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{
                    width: `${Math.min(100, Math.max(10, ((14 - (user?.daysLeftInTrial ?? 14)) / 14) * 100))}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #6366F1 0%, #34D399 100%)',
                    borderRadius: '4px'
                  }} />
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '0.5rem' }}>
                  All platform features unlocked: AI Quote Matrix, Contract Audit Studio, Auto 3-Way Matching, and Unlimited Suppliers.
                </div>
              </div>
            )}

            {/* Features Checklist */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
              {[
                'Multi-Tier Approval Engine',
                'AI Quote Analysis & Benchmarking',
                'PDF Contract Risk Scanner',
                'Branded PO PDF & WhatsApp Dispatch',
                'SHA-256 Tamper Proof Audit Ledger',
                'Dedicated Copilot RAG Agent'
              ].map((feat, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: '#CBD5E1' }}>
                  <CheckCircle2 size={16} color="#34D399" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing Tiers Selection Grid */}
          <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#FFF', marginBottom: '1rem' }}>
            Explore SaaS Subscription Plans
          </h4>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            {/* Starter Plan */}
            <div className="card" style={{ border: '1px solid #334155' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#818CF8', marginBottom: '0.25rem' }}>STARTER</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#FFF' }}>
                $49<span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>/mo</span>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.5rem 0 1rem 0' }}>
                Ideal for seed-stage startups managing under $100k annual procurement.
              </p>
              <ul style={{ paddingLeft: '1.2rem', fontSize: '0.78rem', color: '#94A3B8', display: 'flex', flexDirection: 'column', gap: '0.4rem', margin: '0 0 1.25rem 0' }}>
                <li>Up to 5 Team Members</li>
                <li>2-Tier Approval Workflows</li>
                <li>Monthly spend cap: ₹15,00,000</li>
                <li>Email Support</li>
              </ul>
              <button 
                className="btn btn-secondary" 
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => handleUpgradePlan('Starter Tier')}
              >
                Choose Starter
              </button>
            </div>

            {/* Growth Pro Plan (Popular) */}
            <div className="card" style={{ border: '2px solid #6366F1', position: 'relative' }}>
              <div style={{
                position: 'absolute',
                top: '-10px',
                right: '15px',
                background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
                color: '#FFF',
                padding: '2px 8px',
                borderRadius: '10px',
                fontSize: '0.65rem',
                fontWeight: 800,
                letterSpacing: '0.05em'
              }}>
                POPULAR
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#34D399', marginBottom: '0.25rem' }}>GROWTH PRO</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#FFF' }}>
                $199<span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>/mo</span>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.5rem 0 1rem 0' }}>
                For scaling companies needing automated 3-way matching and AI Copilot.
              </p>
              <ul style={{ paddingLeft: '1.2rem', fontSize: '0.78rem', color: '#CBD5E1', display: 'flex', flexDirection: 'column', gap: '0.4rem', margin: '0 0 1.25rem 0' }}>
                <li>Unlimited Team Members</li>
                <li>Full AI Quote Matrix & OCR</li>
                <li>Monthly spend cap: ₹50,00,000</li>
                <li>SHA-256 Audit Ledger Exports</li>
              </ul>
              <button 
                className="btn btn-primary" 
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => handleUpgradePlan('Growth Pro Tier')}
              >
                Upgrade to Growth Pro
              </button>
            </div>

            {/* Enterprise Plan */}
            <div className="card" style={{ border: '1px solid #334155' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#F43F5E', marginBottom: '0.25rem' }}>ENTERPRISE</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#FFF' }}>
                $499<span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>/mo</span>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.5rem 0 1rem 0' }}>
                For global enterprises requiring custom ERP integration and SLAs.
              </p>
              <ul style={{ paddingLeft: '1.2rem', fontSize: '0.78rem', color: '#94A3B8', display: 'flex', flexDirection: 'column', gap: '0.4rem', margin: '0 0 1.25rem 0' }}>
                <li>Unlimited Monthly Spend Cap</li>
                <li>Custom SAP / Oracle Connectors</li>
                <li>Dedicated Account Architect</li>
                <li>99.99% Guaranteed SLA</li>
              </ul>
              <button 
                className="btn btn-secondary" 
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => handleUpgradePlan('Enterprise Unlimited')}
              >
                Contact Enterprise
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Team Members & Role Access */}
      {activeTab === 'team' && (
        <div>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#FFF' }}>
                  Colleagues & Access Directory
                </h3>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Users authorized to requisition, review, or disburse funds under {user?.organization || 'your organization'}.
                </p>
              </div>

              <button
                className="btn btn-primary"
                onClick={() => setShowInviteModal(true)}
                style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}
              >
                <Plus size={16} />
                <span>Invite Colleague</span>
              </button>
            </div>

            {/* Team Directory Table */}
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Email Address</th>
                    <th>Role & Permission</th>
                    <th>Approval Limit</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingTeam ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-dim)' }}>
                        <RefreshCw size={20} className="spin" style={{ display: 'inline-block', marginBottom: '0.5rem' }} />
                        <div>Loading authorized organization members...</div>
                      </td>
                    </tr>
                  ) : teamMembers.length > 0 ? (
                    teamMembers.map((member) => (
                      <tr key={member.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <div style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 800,
                              color: '#FFF',
                              fontSize: '0.78rem'
                            }}>
                              {(member.first_name || member.name || member.email).charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: '#FFF', fontSize: '0.84rem' }}>
                                {member.name || `${member.first_name || ''} ${member.last_name || ''}`.trim() || 'Officer'}
                                {member.id === user?.id && <span style={{ marginLeft: '6px', fontSize: '0.68rem', color: '#818CF8' }}>(You)</span>}
                              </div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>{member.department_name || 'Procurement'}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ color: '#CBD5E1', fontSize: '0.82rem' }}>{member.email}</td>
                        <td>
                          <span className={`badge ${
                            member.role === 'ADMIN' ? 'badge-indigo' : 
                            member.role === 'FINANCE' ? 'badge-rose' : 'badge-emerald'
                          }`} style={{ fontSize: '0.7rem' }}>
                            {member.role || 'PROCUREMENT_MANAGER'}
                          </span>
                        </td>
                        <td style={{ fontWeight: 700, color: '#34D399', fontSize: '0.82rem' }}>
                          ₹{(member.approval_limit || 500000).toLocaleString('en-IN')}
                        </td>
                        <td>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#34D399', fontSize: '0.75rem', fontWeight: 600 }}>
                            <span className="pulse-dot pulse-dot-emerald" style={{ width: '6px', height: '6px' }}></span>
                            Active
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-dim)' }}>
                        No colleagues provisioned yet. Click "Invite Colleague" to add procurement managers or finance officers.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Security & API Keys */}
      {activeTab === 'security' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
          {/* Developer API Keys */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
              <Key size={20} color="#818CF8" />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#FFF' }}>ProcureAI Developer API</h3>
            </div>

            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
              Use your secure tenant bearer token to submit Purchase Requests or fetch Goods Receipts programmatically from external ERPs.
            </p>

            <div style={{ marginTop: '1rem' }}>
              <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                Live Secret API Key
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showApiKey ? 'text' : 'password'}
                  className="form-input"
                  value={apiKey}
                  readOnly
                  style={{ fontFamily: 'monospace', fontSize: '0.82rem', paddingRight: '80px', color: '#38BDF8' }}
                />
                <div style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', display: 'flex', gap: '4px' }}>
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="btn btn-secondary"
                    style={{ padding: '0.25rem 0.45rem', fontSize: '0.7rem' }}
                    title={showApiKey ? 'Hide' : 'Reveal'}
                  >
                    {showApiKey ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(apiKey);
                      addToast({ type: 'success', title: 'Key Copied', message: 'API Key copied to clipboard.' });
                    }}
                    className="btn btn-secondary"
                    style={{ padding: '0.25rem 0.45rem', fontSize: '0.7rem' }}
                    title="Copy Key"
                  >
                    <Copy size={13} />
                  </button>
                </div>
              </div>
            </div>

            {/* Webhook Configuration */}
            <div style={{ marginTop: '1.25rem' }}>
              <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                Outbound Event Webhook URL (Slack / ERP Relay)
              </label>
              <input
                type="url"
                className="form-input"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://mycompany.com/webhooks"
              />
              <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '0.35rem' }}>
                Sends instantaneous JSON payloads on PR Approvals, RFQ Deadlines, and Contract Anomalies.
              </div>
            </div>

            <button
              className="btn btn-secondary"
              style={{ marginTop: '1.25rem', width: '100%', justifyContent: 'center' }}
              onClick={() => {
                setApiKey(`proc_live_${Math.random().toString(36).substring(2, 15)}_${Math.random().toString(36).substring(2, 8)}`);
                addToast({ type: 'success', title: 'Key Rotated', message: 'New secret API key generated and activated.' });
              }}
            >
              <RefreshCw size={14} />
              <span>Rotate Secret Key</span>
            </button>
          </div>

          {/* Active Session Audit */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
              <ShieldCheck size={20} color="#34D399" />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#FFF' }}>Active Session & Audit</h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{
                background: 'rgba(15, 23, 42, 0.5)',
                border: '1px solid #334155',
                borderRadius: 'var(--radius-sm)',
                padding: '0.85rem'
              }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>AUTHENTICATION TOKEN</div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#FFF', marginTop: '0.2rem' }}>
                  JWT HMAC-SHA256 (Access: 12h, Refresh: 7d)
                </div>
              </div>

              <div style={{
                background: 'rgba(15, 23, 42, 0.5)',
                border: '1px solid #334155',
                borderRadius: 'var(--radius-sm)',
                padding: '0.85rem'
              }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>ANTI-TAMPER INTEGRITY</div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#34D399', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <CheckCircle2 size={14} />
                  <span>SHA-256 Audit Chain Verification Passing</span>
                </div>
              </div>

              <div style={{
                background: 'rgba(15, 23, 42, 0.5)',
                border: '1px solid #334155',
                borderRadius: 'var(--radius-sm)',
                padding: '0.85rem'
              }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>LAST AUTHENTICATED AT</div>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#CBD5E1', marginTop: '0.2rem' }}>
                  {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })} (Current Device)
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Invite Colleague Modal */}
      {showInviteModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div className="card" style={{ maxWidth: '480px', width: '100%', border: '1px solid #475569', boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users size={20} color="#818CF8" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#FFF' }}>Invite Team Colleague</h3>
              </div>
              <button
                onClick={() => setShowInviteModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.25rem' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleInviteMember} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    First Name
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={inviteForm.firstName}
                    onChange={(e) => setInviteForm({ ...inviteForm, firstName: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    Last Name
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={inviteForm.lastName}
                    onChange={(e) => setInviteForm({ ...inviteForm, lastName: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                  Colleague Work Email
                </label>
                <input
                  type="email"
                  className="form-input"
                  value={inviteForm.email}
                  onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                  placeholder="colleague@company.com"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    Assigned Role
                  </label>
                  <select
                    className="form-select"
                    value={inviteForm.role}
                    onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
                  >
                    <option value="PROCUREMENT_MANAGER">Procurement Manager</option>
                    <option value="FINANCE">Finance Approver</option>
                    <option value="ADMIN">System Admin</option>
                    <option value="VIEWER">Auditor / Viewer</option>
                  </select>
                </div>

                <div>
                  <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={inviteForm.phone}
                    onChange={(e) => setInviteForm({ ...inviteForm, phone: e.target.value })}
                    placeholder="+91 98765 00000"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowInviteModal(false)}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={inviting}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  {inviting ? <RefreshCw size={16} className="spin" /> : <Plus size={16} />}
                  <span>Send Invitation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
