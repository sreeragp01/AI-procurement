import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Search, Bell, UserCheck, Bot, Building2, CheckCircle2, AlertTriangle, ShieldAlert, Zap, LogOut, Menu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { procurementAPI } from '../../services/api';

export const Header = ({ onOpenCommandPalette, onToggleMobileMenu }) => {
  const { user, switchRole, switchOrganization, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    fetchNotifications();
    fetchOrganizations();
  }, [user]);

  const fetchOrganizations = async () => {
    if (user && user.organizations && user.organizations.length > 0) {
      setOrganizations(user.organizations);
      return;
    }

    try {
      const res = await procurementAPI.getOrganizations();
      if (res && Array.isArray(res.data) && res.data.length > 0) {
        setOrganizations(res.data);
      } else if (res && res.data && Array.isArray(res.data.results)) {
        setOrganizations(res.data.results);
      }
    } catch (err) {
      console.warn("Could not load dynamic organizations list:", err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await procurementAPI.getNotifications();
      if (res && Array.isArray(res.data)) {
        setNotifications(res.data);
      } else if (res && res.data && Array.isArray(res.data.results)) {
        setNotifications(res.data.results);
      } else {
        setNotifications([]);
      }
    } catch (err) {
      setNotifications([]);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const safeNotifications = Array.isArray(notifications) ? notifications : [];
  const unreadCount = safeNotifications.filter(n => n && !n.is_read).length;

  return (
    <header style={{
      height: '70px',
      borderBottom: '1px solid var(--border-color)',
      background: 'var(--bg-card)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 2rem',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)'
    }}>
      {/* Left Area: Mobile Menu Toggle & Search Input triggering Command Palette */}
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <button 
          className="mobile-menu-btn" 
          onClick={onToggleMobileMenu}
          title="Open Navigation Menu"
        >
          <Menu size={20} />
        </button>

        <div 
          onClick={onOpenCommandPalette}
          style={{ 
            position: 'relative', 
            width: '320px', 
            cursor: 'pointer' 
          }}
          title="Open Command Palette (Ctrl + K)"
        >
        <Search size={16} color="var(--text-dim)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
        <input 
          type="text" 
          readOnly
          placeholder="Search modules, RFQs, POs..." 
          className="form-input"
          style={{ 
            width: '100%', 
            paddingLeft: '38px', 
            paddingRight: '64px',
            height: '38px', 
            fontSize: '0.82rem',
            cursor: 'pointer',
            userSelect: 'none'
          }}
        />
        <div style={{
          position: 'absolute',
          right: '8px',
          top: '50%',
          transform: 'translateY(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: '3px',
          background: 'rgba(30, 41, 59, 0.9)',
          border: '1px solid #334155',
          borderRadius: '5px',
          padding: '2px 6px',
          fontSize: '0.68rem',
          fontWeight: 700,
          color: '#94A3B8'
        }}>
          <span>Ctrl</span>
          <span>K</span>
        </div>
      </div>
      </div>

      {/* Right Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
        {/* Startup Plan Badge with Design System 2.0 Pulse */}
        <div 
          onClick={() => navigate('/profile')}
          style={{
            background: user?.plan === 'TRIAL' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(99, 102, 241, 0.12)',
            border: user?.plan === 'TRIAL' ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(99, 102, 241, 0.35)',
            color: user?.plan === 'TRIAL' ? '#34D399' : '#818CF8',
            padding: '0.3rem 0.65rem',
            borderRadius: '10px',
            fontSize: '0.74rem',
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            letterSpacing: '0.02em',
            cursor: 'pointer',
            transition: 'all 0.15s ease'
          }}
          title="Click to view Subscription & Plan Details (/profile)"
        >
          <span className={`pulse-dot ${user?.plan === 'TRIAL' ? 'pulse-dot-emerald' : 'pulse-dot-indigo'}`}></span>
          <Zap size={13} />
          <span>{user?.plan === 'TRIAL' ? `Growth Trial: ${user?.daysLeftInTrial ?? 14}d left` : `${user?.plan || 'PRO'} Tier`}</span>
        </div>

        {/* Company Organization Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <Building2 size={16} color="#818CF8" />
          <select 
            value={user?.organization || ''} 
            onChange={(e) => {
              const selectedOrg = organizations.find(o => o.name === e.target.value);
              switchOrganization(e.target.value, selectedOrg ? selectedOrg.id : null);
              window.location.reload();
            }}
            className="form-select"
            style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', height: '36px', maxWidth: '180px' }}
          >
            {organizations.length > 0 ? (
              organizations.map(org => (
                <option key={org.id || org.name} value={org.name}>
                  {org.name}
                </option>
              ))
            ) : (
              <option value={user?.organization || 'My Company'}>
                {user?.organization || 'My Company'}
              </option>
            )}
          </select>
        </div>

        {/* Role Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <UserCheck size={16} color="var(--text-muted)" />
          <select 
            value={user?.role || 'ADMIN'} 
            onChange={(e) => switchRole(e.target.value)}
            className="form-select"
            style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', height: '36px' }}
          >
            <option value="ADMIN">Role: Admin</option>
            <option value="PROCUREMENT_MANAGER">Role: Manager</option>
            <option value="FINANCE">Role: Finance</option>
          </select>
        </div>

        {/* Ask AI Button */}
        <button 
          onClick={() => navigate('/copilot-chat')}
          className="btn btn-primary"
          style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
        >
          <Bot size={16} />
          <span>Ask Copilot</span>
        </button>

        {/* Notification Center Bell Dropdown */}
        <div style={{ position: 'relative' }}>
          <div 
            onClick={() => setShowDropdown(!showDropdown)}
            style={{ position: 'relative', cursor: 'pointer', padding: '0.45rem', borderRadius: '8px', background: '#0F172A', border: '1px solid #1E293B' }}
          >
            <Bell size={18} color="#818CF8" />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '4px',
                right: '4px',
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: 'var(--accent-rose)'
              }}></span>
            )}
          </div>

          {/* Notification Popup Dropdown */}
          {showDropdown && (
            <div className="glass-panel" style={{
              position: 'absolute',
              right: 0,
              top: '48px',
              width: '340px',
              padding: '1rem',
              zIndex: 100,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid #1E293B', paddingBottom: '0.5rem' }}>
                <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#FFF' }}>Notification Center</span>
                <span className="badge badge-indigo">{unreadCount} New</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '260px', overflowY: 'auto' }}>
                {safeNotifications.length > 0 ? (
                  safeNotifications.map((n) => (
                    <div 
                      key={n.id} 
                      onClick={() => { setShowDropdown(false); navigate(n.link || '/'); }}
                      style={{
                        padding: '0.65rem',
                        borderRadius: '6px',
                        background: n.is_read ? 'transparent' : 'rgba(99, 102, 241, 0.1)',
                        border: '1px solid #1E293B',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#FFF' }}>{n.title}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{n.message}</div>
                    </div>
                  ))
                ) : (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', textAlign: 'center', padding: '1rem' }}>
                    No unread notifications
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile & Logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', borderLeft: '1px solid var(--border-color)', paddingLeft: '0.85rem' }}>
          <div 
            onClick={() => navigate('/profile')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer', borderRadius: '8px', padding: '2px 6px', transition: 'background 0.15s ease' }}
            title="Open User & Organization Profile"
            className="user-header-profile-btn"
          >
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              color: '#FFF',
              fontSize: '0.85rem'
            }}>
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#FFF', maxWidth: '120px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name || 'Authorized User'}
              </div>
              <div style={{ fontSize: '0.68rem', color: '#818CF8', fontWeight: 600 }}>
                {user?.role || 'Admin'} • Profile
              </div>
            </div>
          </div>
          <button 
            className="btn btn-secondary" 
            style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem', marginLeft: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
            onClick={handleLogout}
            title="Sign Out"
          >
            <LogOut size={13} />
            <span>Exit</span>
          </button>
        </div>
      </div>
    </header>
  );
};
