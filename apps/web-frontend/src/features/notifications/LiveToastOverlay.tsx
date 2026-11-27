"use client";

import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useEffect } from "react";
import {
  type NotificationNavTarget,
  dismissToast,
  markNotificationRead,
  useNotificationsSnapshot,
} from "@/lib/notificationsStore";

interface Props {
  onNavigateTarget: (target: NotificationNavTarget) => void;
}

/** Floating bottom-right live event popups for newly observed dashboard & mesh events. */
export function LiveToastOverlay({ onNavigateTarget }: Props) {
  const { activeToasts } = useNotificationsSnapshot();

  useEffect(() => {
    if (activeToasts.length === 0) return;
    const timers = activeToasts.map((toast) =>
      setTimeout(() => {
        dismissToast(toast.id);
      }, 4500),
    );
    return () => {
      for (const t of timers) clearTimeout(t);
    };
  }, [activeToasts]);

  if (activeToasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-3 left-3 right-3 sm:left-auto sm:bottom-5 sm:right-5 z-50 flex flex-col gap-2.5 sm:w-full sm:max-w-sm">
      {activeToasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-3 rounded-xl border border-[#23272E] bg-[#111315]/95 p-3.5 text-white shadow-xl backdrop-blur-md transition-all"
        >
          <div className="mt-0.5 shrink-0">
            {toast.kind === "critical" ? (
              <XCircle className="h-4 w-4 text-rose-400" />
            ) : toast.kind === "warning" ? (
              <AlertTriangle className="h-4 w-4 text-amber-400" />
            ) : toast.kind === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-[#B9F046]" />
            ) : (
              <Info className="h-4 w-4 text-emerald-400" />
            )}
          </div>

          <div
            className="min-w-0 flex-1 cursor-pointer"
            onClick={() => {
              markNotificationRead(toast.id, true);
              dismissToast(toast.id);
              if (toast.actionTarget) {
                onNavigateTarget(toast.actionTarget);
              } else {
                onNavigateTarget({ type: "sidebar", nav: "notifications" });
              }
            }}
          >
            <div className="flex items-center gap-2">
              <span className="truncate text-xs font-extrabold text-white">{toast.title}</span>
              <span className="rounded bg-[#1E2228] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#9CA3AF]">
                {toast.sourceLabel}
              </span>
            </div>
            <p className="mt-0.5 line-clamp-2 text-[11px] text-[#9CA3AF] leading-snug">
              {toast.detail}
            </p>
          </div>

          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Close notification"
            className="shrink-0 rounded p-0.5 text-[#6B7280] hover:bg-[#1E2228] hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
