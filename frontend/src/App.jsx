import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Layout } from './components/layout/Layout';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { Dashboard } from './pages/Dashboard';
import { ApprovalCenter } from './pages/ApprovalCenter';
import { Vendors } from './pages/Vendors';
import { VendorPortal } from './pages/VendorPortal';
import { PurchaseRequests } from './pages/PurchaseRequests';
import { RFQs } from './pages/RFQs';
import { AIQuoteComparison } from './pages/AIQuoteComparison';
import { PurchaseOrders } from './pages/PurchaseOrders';
import { GoodsReceipts } from './pages/GoodsReceipts';
import { Invoices } from './pages/Invoices';
import { Payments } from './pages/Payments';
import { ContractAudit } from './pages/ContractAudit';
import { AuditLedger } from './pages/AuditLedger';
import { AICopilotChat } from './pages/AICopilotChat';
import { UserProfile } from './pages/UserProfile';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Landing & Login Pages */}
              <Route path="/landing" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />

              {/* SaaS Application Shell */}
              <Route path="/" element={<Layout />}>
                <Route index element={<Dashboard />} />
                <Route path="approvals" element={<ApprovalCenter />} />
                <Route path="vendors" element={<Vendors />} />
                <Route path="vendor-portal" element={<VendorPortal />} />
                <Route path="purchase-requests" element={<PurchaseRequests />} />
                <Route path="rfqs" element={<RFQs />} />
                <Route path="ai-quote-comparison" element={<AIQuoteComparison />} />
                <Route path="purchase-orders" element={<PurchaseOrders />} />
                <Route path="goods-receipts" element={<GoodsReceipts />} />
                <Route path="invoices" element={<Invoices />} />
                <Route path="payments" element={<Payments />} />
                <Route path="contract-audit" element={<ContractAudit />} />
                <Route path="audit-ledger" element={<AuditLedger />} />
                <Route path="copilot-chat" element={<AICopilotChat />} />
                <Route path="profile" element={<UserProfile />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
