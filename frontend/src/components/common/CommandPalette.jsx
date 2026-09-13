import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  ArrowRight, 
  LayoutDashboard, 
  CheckSquare, 
  Users, 
  Building2, 
  FileText, 
  Send, 
  Scale, 
  Truck, 
  PackageCheck, 
  FileCheck, 
  CreditCard, 
  ShieldAlert, 
  ShieldCheck, 
  Bot, 
  PlusCircle, 
  Sparkles, 
  CornerDownLeft,
  X,
  UserCheck
} from 'lucide-react';

export const CommandPalette = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  // Define commands & pages
  const items = [
    // Quick Actions
    { id: 'act-pr', title: 'Create New Purchase Request', category: 'Quick Actions', icon: PlusCircle, path: '/purchase-requests', shortcut: 'PR' },
    { id: 'act-quote', title: 'Compare Vendor Quotes via AI Matrix', category: 'Quick Actions', icon: Scale, path: '/ai-quote-comparison', shortcut: 'AI' },
    { id: 'act-contract', title: 'Scan Contract PDF for Legal Risks', category: 'Quick Actions', icon: ShieldAlert, path: '/contract-audit', shortcut: 'AUD' },
    { id: 'act-chat', title: 'Ask Copilot: Query Procurement Database', category: 'Quick Actions', icon: Bot, path: '/copilot-chat', shortcut: 'RAG' },
    
    // Core Workflow Navigation
    { id: 'nav-dash', title: 'Procurement Executive Dashboard', category: 'Modules', icon: LayoutDashboard, path: '/' },
    { id: 'nav-appr', title: 'Approval Center (Multi-Tier Rules)', category: 'Modules', icon: CheckSquare, path: '/approvals' },
    { id: 'nav-vend', title: 'Vendor Directory & Tier Benchmarks', category: 'Modules', icon: Users, path: '/vendors' },
    { id: 'nav-vport', title: 'Supplier Portal (Self-Service Bidding)', category: 'Modules', icon: Building2, path: '/vendor-portal' },
    { id: 'nav-pr-list', title: 'Purchase Requests (PR Requisitions)', category: 'Modules', icon: FileText, path: '/purchase-requests' },
    { id: 'nav-rfq', title: 'RFQs & Competitive Bidding Dispatch', category: 'Modules', icon: Send, path: '/rfqs' },
    { id: 'nav-po', title: 'Purchase Orders (PO Tracking)', category: 'Modules', icon: Truck, path: '/purchase-orders' },
    { id: 'nav-grn', title: 'Goods Receipt Note (GRN Warehouse)', category: 'Modules', icon: PackageCheck, path: '/goods-receipts' },
    { id: 'nav-inv', title: 'Invoices & Automated 3-Way Matching', category: 'Modules', icon: FileCheck, path: '/invoices' },
    { id: 'nav-pay', title: 'Bank Disbursements (RTGS & Wire)', category: 'Modules', icon: CreditCard, path: '/payments' },
    { id: 'nav-audit', title: 'Audit Ledger & SHA-256 Tamper Proofs', category: 'Modules', icon: ShieldCheck, path: '/audit-ledger' },
    { id: 'nav-prof', title: 'User Profile, Organization & Billing Settings', category: 'Modules', icon: UserCheck, path: '/profile', shortcut: 'ME' },
  ];

  // Filter items based on search query
  const filteredItems = items.filter((item) =>
    item.title.toLowerCase().includes(query.toLowerCase()) ||
    item.category.toLowerCase().includes(query.toLowerCase())
  );

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => {
        if (inputRef.current) inputRef.current.focus();
      }, 50);
    }
  }, [isOpen]);

  // Keep selected index within bounds
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Scroll active item into view
  useEffect(() => {
    if (listRef.current) {
      const activeElement = listRef.current.querySelector('.command-palette-item.active');
      if (activeElement) {
        activeElement.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (filteredItems.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % (filteredItems.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        handleSelect(filteredItems[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const handleSelect = (item) => {
    onClose();
    navigate(item.path);
  };

  if (!isOpen) return null;

  return (
    <div 
      className="command-palette-backdrop" 
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="command-palette-modal">
        {/* Search Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          padding: '1rem 1.25rem',
          borderBottom: '1px solid #1E293B',
          background: 'rgba(15, 23, 42, 0.95)'
        }}>
          <Search size={20} color="#818CF8" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command or search procurement modules..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#FFF',
              fontSize: '1rem',
              fontFamily: 'Inter, sans-serif'
            }}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              style={{ background: 'transparent', border: 'none', color: '#64748B', cursor: 'pointer', padding: '2px' }}
            >
              <X size={16} />
            </button>
          )}
          <span style={{
            fontSize: '0.7rem',
            fontWeight: 700,
            background: 'rgba(99, 102, 241, 0.15)',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            color: '#818CF8',
            padding: '0.2rem 0.5rem',
            borderRadius: '6px'
          }}>
            ESC
          </span>
        </div>

        {/* Results List */}
        <div 
          ref={listRef}
          style={{
            maxHeight: '380px',
            overflowY: 'auto',
            padding: '0.75rem'
          }}
        >
          {filteredItems.length > 0 ? (
            filteredItems.map((item, index) => {
              const Icon = item.icon;
              const isSelected = index === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`command-palette-item ${isSelected ? 'active' : ''}`}
                >
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: isSelected ? '#6366F1' : 'rgba(30, 41, 59, 0.8)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: isSelected ? '#FFF' : '#94A3B8',
                    transition: 'all 0.15s',
                    flexShrink: 0
                  }}>
                    <Icon size={18} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: isSelected ? '#FFF' : '#E2E8F0' }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: isSelected ? '#C7D2FE' : '#64748B' }}>
                      {item.category} • {item.path}
                    </div>
                  </div>

                  {item.shortcut && (
                    <span style={{
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      background: isSelected ? 'rgba(255, 255, 255, 0.2)' : 'rgba(30, 41, 59, 0.6)',
                      color: isSelected ? '#FFF' : '#818CF8',
                      padding: '0.15rem 0.45rem',
                      borderRadius: '4px'
                    }}>
                      {item.shortcut}
                    </span>
                  )}

                  {isSelected && (
                    <CornerDownLeft size={16} color="#A5B4FC" style={{ flexShrink: 0 }} />
                  )}
                </div>
              );
            })
          ) : (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>
              <Sparkles size={28} color="#6366F1" style={{ margin: '0 auto 0.5rem', opacity: 0.7 }} />
              <div style={{ fontSize: '0.9rem', color: '#94A3B8', fontWeight: 600 }}>No matching commands found</div>
              <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '0.2rem' }}>
                Try searching for "Quote", "Approval", "Contract", or "RFQ"
              </div>
            </div>
          )}
        </div>

        {/* Footer Shortcut Hints */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0.65rem 1.25rem',
          background: '#090E1A',
          borderTop: '1px solid #1E293B',
          fontSize: '0.75rem',
          color: '#64748B'
        }}>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <span><strong style={{ color: '#94A3B8' }}>↑ ↓</strong> to navigate</span>
            <span><strong style={{ color: '#94A3B8' }}>↵</strong> to select</span>
            <span><strong style={{ color: '#94A3B8' }}>ESC</strong> to close</span>
          </div>
          <span style={{ color: '#818CF8', fontWeight: 600 }}>ProcureAI Copilot Navigation</span>
        </div>
      </div>
    </div>
  );
};
