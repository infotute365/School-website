'use client';
import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { cn } from '@/lib/utils.js';

const ToastCtx = createContext(() => {});
export const MeContext = createContext(null); // signed-in admin (or null)
export const useToast = () => useContext(ToastCtx);
export const useMe = () => useContext(MeContext);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const id = useRef(0);
  const push = useCallback((message, type = 'success') => {
    const k = ++id.current;
    setItems((x) => [...x, { k, message, type }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.k !== k)), type === 'error' ? 8000 : 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-20 left-1/2 z-[200] flex w-full max-w-md -translate-x-1/2 flex-col gap-2 px-4" aria-live="polite">
        {items.map((t) => (
          <div key={t.k} role={t.type === 'error' ? 'alert' : 'status'} className={cn('pointer-events-auto animate-fadeUp rounded-xl px-4 py-3 text-sm font-medium shadow-lift', t.type === 'error' ? 'bg-red-600 text-white' : t.type === 'info' ? 'bg-navy-800 text-white' : 'bg-emerald-600 text-white')}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
