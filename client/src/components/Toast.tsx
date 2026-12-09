import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useT } from '../i18n';
import { cn } from '../lib/cn';
import { Button, IconButton, Modal } from './ui';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  title?: string;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
}

interface ToastContextValue {
  showToast: (type: ToastType, message: string, title?: string, duration?: number) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
};

const toastIcon = {
  success: { icon: CheckCircle2, className: 'text-success' },
  error: { icon: AlertOctagon, className: 'text-danger' },
  warning: { icon: AlertTriangle, className: 'text-warning' },
  info: { icon: Info, className: 'text-primary' },
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useT();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<{
    options: ConfirmOptions;
    resolve: (value: boolean) => void;
  } | null>(null);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (type: ToastType, message: string, title?: string, duration = 4500) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, message, title }]);
      if (duration > 0) setTimeout(() => removeToast(id), duration);
    },
    [removeToast]
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      showToast,
      success: (message, title) => showToast('success', message, title ?? t('toast.success')),
      error: (message, title) => showToast('error', message, title ?? t('toast.error')),
      warning: (message, title) => showToast('warning', message, title ?? t('toast.warning')),
      info: (message, title) => showToast('info', message, title ?? t('toast.info')),
      confirm: (options) => new Promise<boolean>((resolve) => setConfirmDialog({ options, resolve })),
    }),
    [showToast, t]
  );

  const closeConfirm = (result: boolean) => {
    confirmDialog?.resolve(result);
    setConfirmDialog(null);
  };

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col gap-2 sm:left-auto sm:right-4 sm:w-96"
      >
        {toasts.map((toast) => {
          const { icon: Icon, className } = toastIcon[toast.type];
          return (
            <div
              key={toast.id}
              role={toast.type === 'error' ? 'alert' : 'status'}
              className="pointer-events-auto flex items-start gap-3 rounded-xl border border-border bg-surface p-4 text-fg shadow-overlay animate-fade-in"
            >
              <Icon className={cn('h-5 w-5 shrink-0', className)} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                {toast.title && <p className="text-sm font-semibold">{toast.title}</p>}
                <p className="mt-1 break-words text-sm text-muted">{toast.message}</p>
              </div>
              <IconButton icon={X} label={t('toast.dismiss')} size="sm" onClick={() => removeToast(toast.id)} />
            </div>
          );
        })}
      </div>

      <Modal
        open={!!confirmDialog}
        onClose={() => closeConfirm(false)}
        title={confirmDialog?.options.title ?? ''}
        size="sm"
        closeLabel={t('common.close')}
        footer={
          <>
            <Button variant="secondary" onClick={() => closeConfirm(false)}>
              {confirmDialog?.options.cancelLabel ?? t('common.cancel')}
            </Button>
            <Button
              variant={confirmDialog?.options.isDestructive ? 'danger' : 'primary'}
              onClick={() => closeConfirm(true)}
            >
              {confirmDialog?.options.confirmLabel ?? t('common.confirm')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">{confirmDialog?.options.message}</p>
      </Modal>
    </ToastContext.Provider>
  );
};
