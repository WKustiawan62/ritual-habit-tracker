import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ToastContext, type ToastAction } from './toastContext';
import { Icon } from './Icon';

interface ToastValue {
  message: string;
  action?: ToastAction;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastValue | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const showToast = useCallback((message: string, action?: ToastAction) => {
    window.clearTimeout(timer.current);
    setToast({ message, action });
    timer.current = window.setTimeout(() => setToast(null), action ? 8000 : 4500);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-4 bottom-24 z-[80] flex justify-center lg:bottom-6"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {toast && (
          <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-inverse-surface px-4 py-3 text-inverse-on-surface shadow-xl">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-fixed text-on-primary-fixed">
              <Icon name="check" size={17} />
            </span>
            <p className="flex-1 text-sm font-medium leading-5">{toast.message}</p>
            {toast.action && (
              <button
                type="button"
                className="min-h-11 shrink-0 rounded-lg px-2 font-semibold text-primary-fixed underline underline-offset-4"
                onClick={() => {
                  toast.action?.onClick();
                  setToast(null);
                }}
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              className="grid size-11 shrink-0 place-items-center rounded-lg opacity-70 hover:opacity-100"
              aria-label="Tutup notifikasi"
              onClick={() => setToast(null)}
            >
              <Icon name="x" size={17} />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
