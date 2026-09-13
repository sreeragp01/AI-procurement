import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  // Synchronously hydrate from cached_user to guarantee instant zero-blank-screen rendering
  const [user, setUser] = useState(() => {
    if (typeof window === 'undefined') return null;
    try {
      const cached = localStorage.getItem('cached_user');
      const token = localStorage.getItem('access_token');
      if (cached && token) {
        return JSON.parse(cached);
      }
      return null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(() => {
    if (typeof window === 'undefined') return false;
    const token = localStorage.getItem('access_token');
    const cached = localStorage.getItem('cached_user');
    // Only block with loading state if there is a token but no cached user yet
    return !!(token && !cached);
  });

  useEffect(() => {
    initAuth();
  }, []);

  const initAuth = async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const res = await authAPI.getMe();
      if (res && res.data) {
        const userData = res.data;
        const activeOrgId = localStorage.getItem('active_org_id') || userData.organization?.id;
        
        const authenticatedUser = {
          id: userData.id,
          email: userData.email,
          firstName: userData.first_name || '',
          lastName: userData.last_name || '',
          phone: userData.phone || '',
          department: userData.department_name || 'Procurement & Operations',
          approvalLimit: userData.approval_limit || 500000,
          name: userData.name || `${userData.first_name || ''} ${userData.last_name || ''}`.trim() || userData.email,
          role: userData.role || 'ADMIN',
          organization: userData.organization?.name || userData.organization_name || 'Apex Global Procurement',
          organizationId: activeOrgId,
          domain: userData.organization?.domain || '',
          plan: userData.organization?.plan_tier || 'TRIAL',
          daysLeftInTrial: userData.organization?.days_left_in_trial ?? 14,
          maxMonthlySpend: userData.organization?.max_monthly_spend ?? 5000000,
          organizations: userData.organizations || [],
          isAuthenticated: true
        };

        setUser(authenticatedUser);
        localStorage.setItem('cached_user', JSON.stringify(authenticatedUser));
        if (activeOrgId) {
          localStorage.setItem('active_org_id', activeOrgId);
        }
      }
    } catch (err) {
      console.warn("Session verification note:", err);
      // Only clear if 401 specifically returned by auth endpoint
      if (err && err.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('active_org_id');
        localStorage.removeItem('cached_user');
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const login = async (credentials) => {
    setLoading(true);
    try {
      const res = await authAPI.login({
        email: credentials.email,
        password: credentials.password
      });

      if (res && res.data) {
        const { access, refresh, user: userData } = res.data;
        localStorage.setItem('access_token', access);
        if (refresh) localStorage.setItem('refresh_token', refresh);

        const activeOrgId = userData.organization?.id;
        if (activeOrgId) {
          localStorage.setItem('active_org_id', activeOrgId);
        }

        const authenticatedUser = {
          id: userData.id,
          email: userData.email,
          firstName: userData.first_name || '',
          lastName: userData.last_name || '',
          phone: userData.phone || '',
          department: userData.department_name || 'Procurement & Operations',
          approvalLimit: userData.approval_limit || 500000,
          name: userData.name || `${userData.first_name || ''} ${userData.last_name || ''}`.trim() || userData.email,
          role: userData.role || 'ADMIN',
          organization: userData.organization?.name || userData.organization_name || 'My Organization',
          organizationId: activeOrgId,
          domain: userData.organization?.domain || '',
          plan: userData.organization?.plan_tier || 'TRIAL',
          daysLeftInTrial: userData.organization?.days_left_in_trial ?? 14,
          maxMonthlySpend: userData.organization?.max_monthly_spend ?? 5000000,
          organizations: userData.organizations || [],
          isAuthenticated: true
        };

        setUser(authenticatedUser);
        localStorage.setItem('cached_user', JSON.stringify(authenticatedUser));
        setLoading(false);
        return { success: true, user: authenticatedUser };
      }
    } catch (err) {
      console.error("Login failed:", err);
      let errorMsg = "Invalid email or password.";
      if (err.data) {
        if (typeof err.data === 'string') errorMsg = err.data;
        else if (err.data.detail) errorMsg = err.data.detail;
        else if (err.data.non_field_errors) errorMsg = err.data.non_field_errors[0];
      }
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const register = async (formData) => {
    setLoading(true);
    try {
      const res = await authAPI.register({
        email: formData.email,
        password: formData.password,
        first_name: formData.first_name,
        last_name: formData.last_name,
        company_name: formData.company_name,
        role: formData.role || 'ADMIN',
        phone: formData.phone || ''
      });

      if (res && res.data) {
        const { access, refresh, user: userData } = res.data;
        localStorage.setItem('access_token', access);
        if (refresh) localStorage.setItem('refresh_token', refresh);

        const activeOrgId = userData.organization?.id;
        if (activeOrgId) {
          localStorage.setItem('active_org_id', activeOrgId);
        }

        const authenticatedUser = {
          id: userData.id,
          email: userData.email,
          firstName: userData.first_name || '',
          lastName: userData.last_name || '',
          phone: userData.phone || '',
          department: userData.department_name || 'Procurement & Operations',
          approvalLimit: userData.approval_limit || 500000,
          name: userData.name || `${userData.first_name || ''} ${userData.last_name || ''}`.trim() || userData.email,
          role: userData.role || 'ADMIN',
          organization: userData.organization?.name || formData.company_name,
          organizationId: activeOrgId,
          domain: userData.organization?.domain || '',
          plan: userData.organization?.plan_tier || 'TRIAL',
          daysLeftInTrial: userData.organization?.days_left_in_trial ?? 14,
          maxMonthlySpend: userData.organization?.max_monthly_spend ?? 5000000,
          organizations: userData.organizations || [],
          isAuthenticated: true
        };

        setUser(authenticatedUser);
        localStorage.setItem('cached_user', JSON.stringify(authenticatedUser));
        setLoading(false);
        return { success: true, user: authenticatedUser };
      }
    } catch (err) {
      console.error("Registration failed:", err);
      let errorMsg = "Registration failed. Please check your inputs.";
      if (err.data) {
        if (typeof err.data === 'string') errorMsg = err.data;
        else if (err.data.email) errorMsg = err.data.email[0];
        else if (err.data.password) errorMsg = err.data.password[0];
        else if (err.data.detail) errorMsg = err.data.detail;
      }
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      const refresh = localStorage.getItem('refresh_token');
      if (refresh) {
        await authAPI.logout(refresh).catch(() => {});
      }
    } catch (err) {
      console.warn("Logout API warning:", err);
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('active_org_id');
      localStorage.removeItem('cached_user');
      setUser(null);
    }
  };

  const switchRole = (newRole) => {
    setUser(prev => prev ? ({ ...prev, role: newRole }) : null);
  };

  const switchOrganization = (orgName, orgId = null) => {
    if (orgId) {
      localStorage.setItem('active_org_id', orgId);
    } else {
      localStorage.removeItem('active_org_id');
    }
    setUser(prev => prev ? ({
      ...prev,
      organization: orgName,
      organizationId: orgId
    }) : null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      login, 
      register, 
      logout, 
      switchRole, 
      switchOrganization,
      refreshUser: initAuth
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
