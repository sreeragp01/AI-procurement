const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

let isRefreshing = false;
let refreshSubscribers = [];

const subscribeTokenRefresh = (cb) => {
  refreshSubscribers.push(cb);
};

const onRefreshed = (token) => {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
};

const customFetch = async (endpoint, options = {}, isRetry = false) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const isFormData = options.body instanceof FormData;

  const authHeaders = {};
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token');
    const orgId = localStorage.getItem('active_org_id');
    if (token) authHeaders['Authorization'] = `Bearer ${token}`;
    if (orgId && orgId !== 'undefined' && orgId !== 'null' && orgId.trim() !== '') {
      authHeaders['X-Organization-ID'] = orgId;
    }
  }

  const headers = isFormData
    ? { ...authHeaders, ...(options.headers || {}) }
    : {
        'Content-Type': 'application/json',
        ...authHeaders,
        ...(options.headers || {}),
      };

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (networkErr) {
    console.error(`Network fetch failed for ${endpoint}:`, networkErr);
    throw networkErr;
  }

  const contentType = response.headers.get('content-type');
  let data = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json().catch(() => null);
  } else {
    data = await response.text().catch(() => null);
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      const isAuthEndpoint = endpoint.startsWith('/auth/login') || endpoint.startsWith('/auth/register');
      const refreshToken = localStorage.getItem('refresh_token');

      // Attempt automatic JWT refresh if we have a refresh token and this is not an auth attempt
      if (!isRetry && refreshToken && !isAuthEndpoint && !endpoint.startsWith('/auth/refresh')) {
        if (!isRefreshing) {
          isRefreshing = true;
          try {
            const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh/`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ refresh: refreshToken }),
            });

            if (refreshRes.ok) {
              const refreshData = await refreshRes.json();
              const newAccess = refreshData.access;
              localStorage.setItem('access_token', newAccess);
              if (refreshData.refresh) {
                localStorage.setItem('refresh_token', refreshData.refresh);
              }
              isRefreshing = false;
              onRefreshed(newAccess);
              return customFetch(endpoint, options, true);
            } else {
              isRefreshing = false;
              // Refresh token is expired or revoked: clear session cleanly
              localStorage.removeItem('access_token');
              localStorage.removeItem('refresh_token');
              localStorage.removeItem('active_org_id');
              localStorage.removeItem('cached_user');
              if (window.location.pathname !== '/login' && window.location.pathname !== '/landing') {
                window.location.href = '/login';
              }
            }
          } catch (refreshErr) {
            isRefreshing = false;
            console.warn("Token refresh attempt encountered network error:", refreshErr);
          }
        } else {
          return new Promise((resolve) => {
            subscribeTokenRefresh(() => {
              resolve(customFetch(endpoint, options, true));
            });
          });
        }
      } else if (endpoint === '/auth/me/' && !isRetry) {
        // Only force logout if the core session verification endpoint /auth/me/ fails
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('active_org_id');
        localStorage.removeItem('cached_user');
        if (window.location.pathname !== '/login' && window.location.pathname !== '/landing') {
          window.location.href = '/login';
        }
      }
    }

    const error = new Error(`HTTP error! status: ${response.status}`);
    error.data = data;
    error.status = response.status;
    throw error;
  }

  return { data, status: response.status };
};

export const authAPI = {
  login: (credentials) => customFetch('/auth/login/', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (userData) => customFetch('/auth/register/', { method: 'POST', body: JSON.stringify(userData) }),
  logout: (refreshToken) => customFetch('/auth/logout/', { method: 'POST', body: JSON.stringify({ refresh: refreshToken }) }),
  getMe: () => customFetch('/auth/me/'),
  updateProfile: (profileData) => customFetch('/auth/me/', { method: 'PATCH', body: JSON.stringify(profileData) }),
  changePassword: (passwordData) => customFetch('/auth/change-password/', { method: 'POST', body: JSON.stringify(passwordData) }),
  getTeamMembers: () => customFetch('/auth/users/'),
  inviteTeamMember: (memberData) => customFetch('/auth/users/', { method: 'POST', body: JSON.stringify(memberData) }),
  refreshToken: (refreshToken) => customFetch('/auth/refresh/', { method: 'POST', body: JSON.stringify({ refresh: refreshToken }) }),
};

export const vendorsAPI = {
  getVendors: () => customFetch('/vendors/'),
  getVendorById: (id) => customFetch(`/vendors/${id}/`),
  createVendor: (data) => customFetch('/vendors/', { method: 'POST', body: JSON.stringify(data) }),
  getCategories: () => customFetch('/vendors/categories/'),
};

export const procurementAPI = {
  getOrganizations: () => customFetch('/organizations/'),
  updateOrganization: (id, data) => customFetch(`/organizations/${id}/`, { method: 'PATCH', body: JSON.stringify(data) }),
  getDepartments: () => customFetch('/departments/'),

  getPurchaseRequests: () => customFetch('/purchase-requests/'),
  createPurchaseRequest: (data) => customFetch('/purchase-requests/', { method: 'POST', body: JSON.stringify(data) }),
  approvePurchaseRequest: (id, data) => customFetch(`/purchase-requests/${id}/approve/`, { method: 'POST', body: JSON.stringify(data || {}) }),
  rejectPurchaseRequest: (id, data) => customFetch(`/purchase-requests/${id}/reject/`, { method: 'POST', body: JSON.stringify(data || {}) }),
  generateRFQ: (id) => customFetch(`/purchase-requests/${id}/generate-rfq/`, { method: 'POST' }),

  getWorkflowRules: () => customFetch('/workflow-rules/'),
  getApprovalRules: () => customFetch('/approval-rules/'),
  getApprovalLogs: () => customFetch('/approval-logs/'),

  getNotifications: () => customFetch('/notifications/'),
  markNotificationRead: (id) => customFetch(`/notifications/${id}/mark-read/`, { method: 'POST' }),

  getRFQs: () => customFetch('/rfqs/'),
  getVendorInvitations: () => customFetch('/vendor-invitations/'),

  getPurchaseOrders: () => customFetch('/purchase-orders/'),
  createPOFromQuotation: (data) => customFetch('/purchase-orders/create-from-quotation/', { method: 'POST', body: JSON.stringify(data) }),
  advancePOStatus: (id) => customFetch(`/purchase-orders/${id}/advance-status/`, { method: 'POST' }),

  getGoodsReceipts: () => customFetch('/goods-receipts/'),
  createGoodsReceipt: (data) => customFetch('/goods-receipts/', { method: 'POST', body: JSON.stringify(data) }),

  getInvoices: () => customFetch('/invoices/'),
  createInvoice: (data) => customFetch('/invoices/', { method: 'POST', body: JSON.stringify(data) }),

  getPayments: () => customFetch('/payments/'),
  createPayment: (data) => customFetch('/payments/', { method: 'POST', body: JSON.stringify(data) }),
  simulateCycle: (data = {}) => customFetch('/procurement/simulate-cycle/', { method: 'POST', body: JSON.stringify(data) }),
};

export const quotationsAPI = {
  getQuotations: (rfqId) => customFetch(`/quotations/${rfqId ? `?rfq=${rfqId}` : ''}`),
  createQuotation: (data) => customFetch('/quotations/', { method: 'POST', body: JSON.stringify(data) }),
  uploadQuotationPDF: (formData) => customFetch('/quotations/upload/', { method: 'POST', body: formData }),
};

export const contractsAPI = {
  getContracts: () => customFetch('/contracts/'),
  uploadContractPDF: (formData) => customFetch('/contracts/upload-audit/', { method: 'POST', body: formData }),
};

export const aiAPI = {
  getQuoteMatrix: (rfqId) => customFetch(`/ai/quote-matrix/${rfqId}/`),
  auditContractRisk: (title, vendorId) => customFetch('/ai/audit-contract-risk/', { method: 'POST', body: JSON.stringify({ title, vendor_id: vendorId }) }),
  copilotChat: (query) => customFetch('/ai/copilot-chat/', { method: 'POST', body: JSON.stringify({ query }) }),
  recommendVendors: (rfqId) => customFetch('/ai/recommend-vendors/', { method: 'POST', body: JSON.stringify({ rfq_id: rfqId }) }),
  getSpendForecasting: () => customFetch('/ai/spend-forecasting/'),
  getProposals: () => customFetch('/ai/proposals/'),
  confirmProposal: (id, payload) => customFetch(`/ai/proposals/${id}/confirm/`, { method: 'POST', body: JSON.stringify(payload) }),
};

export const auditAPI = {
  getEvents: (params = '') => customFetch(`/audit/events/${params ? `?${params}` : ''}`),
};

export const dashboardAPI = {
  getMetrics: () => customFetch('/dashboard/metrics/'),
};
