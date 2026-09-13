import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, ShieldAlert, Sparkles, X, Info } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((type, message, title) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 9);
    const newToast = { id, type, message, title };

    setToasts((prev) => [...prev, newToast]);

    // Auto dismiss after 4.5 seconds
    setTimeout(() => {
      removeToast(id);
    }, 4500);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = {
    success: (message, title = 'Success') => addToast('success', message, title),
    error: (message, title = 'Error') => addToast('error', message, title),
    warning: (message, title = 'Warning') => addToast('warning', message, title),
    info: (message, title = 'Notice') => addToast('info', message, title),
  };

  const getToastStyles = (type) => {
    switch (type) {
      case 'success':
        return {
          border: '1px solid rgba(16, 185, 129, 0.4)',
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(6, 78, 59, 0.4) 100%)',
          color: '#34D399',
          icon: <CheckCircle2 size={20} color="#34D399" />,
          glow: '0 8px 24px rgba(16, 185, 129, 0.25)',
        };
      case 'error':
        return {
          border: '1px solid rgba(244, 63, 94, 0.4)',
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(136, 19, 55, 0.4) 100%)',
          color: '#FB7185',
          icon: <ShieldAlert size={20} color="#FB7185" />,
          glow: '0 8px 24px rgba(244, 63, 94, 0.25)',
        };
      case 'warning':
        return {
          border: '1px solid rgba(245, 158, 11, 0.4)',
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(120, 53, 15, 0.4) 100%)',
          color: '#FBBF24',
          icon: <AlertTriangle size={20} color="#FBBF24" />,
          glow: '0 8px 24px rgba(245, 158, 11, 0.25)',
        };
      case 'info':
      default:
        return {
          border: '1px solid rgba(99, 102, 241, 0.4)',
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(49, 46, 129, 0.4) 100%)',
          color: '#818CF8',
          icon: <Sparkles size={20} color="#818CF8" />,
          glow: '0 8px 24px rgba(99, 102, 241, 0.25)',
        };
    }
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Stacked Toasts Container */}
      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => {
          const style = getToastStyles(t.type);
          return (
            <div
              key={t.id}
              className="toast-item glass-panel"
              style={{
                border: style.border,
                background: style.background,
                boxShadow: style.glow,
                padding: '1rem 1.25rem',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.85rem',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
              }}
            >
              <div style={{ marginTop: '2px', flexShrink: 0 }}>{style.icon}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#FFF' }}>
                  {t.title}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#CBD5E1', marginTop: '0.2rem', lineHeight: 1.45 }}>
                  {t.message}
                </div>
              </div>
              <button
                onClick={() => removeToast(t.id)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  padding: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'color 0.2s',
                  flexShrink: 0,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = '#FFF')}
                onMouseLeave={(e) => (e.currentTarget.style.color = '#94A3B8')}
                title="Dismiss"
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
