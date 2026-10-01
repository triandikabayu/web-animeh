"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastType = "success" | "error" | "info";
interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

const ToastContext = createContext<{ toast: (message: string, type?: ToastType) => void }>({
  toast: () => {},
});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, type: ToastType = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed bottom-20 right-4 z-[100] flex flex-col gap-2 md:bottom-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex items-center gap-2 rounded-lg border px-4 py-3 text-sm shadow-lg backdrop-blur",
              "bg-card/95",
              t.type === "success" && "border-green-500/40",
              t.type === "error" && "border-red-500/40",
              t.type === "info" && "border-[var(--color-border)]"
            )}
          >
            {t.type === "success" && <CheckCircle2 className="h-4 w-4 text-green-400" />}
            {t.type === "error" && <XCircle className="h-4 w-4 text-red-400" />}
            {t.type === "info" && <Info className="h-4 w-4 text-fg-muted" />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
