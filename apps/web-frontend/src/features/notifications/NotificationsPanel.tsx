"use client";

import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  Info,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { CircuitLogoSvg } from "@/components/logo";
import {
  type AppNotification,
  type NotificationNavTarget,
  clearReadNotifications,
  dismissNotification,
  markAllNotificationsRead,
  markNotificationRead,
  restoreDismissedNotifications,
  setToastsEnabled,
  useNotificationsSnapshot,
} from "@/lib/notificationsStore";

interface Props {
  online: boolean;
  onNavigateTarget: (target: NotificationNavTarget) => void;
}

type FilterKind = "all" | "critical" | "warning" | "mesh" | "account";

function formatEventTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 10) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function matchesFilter(item: AppNotification, filter: FilterKind): boolean {
  if (filter === "all") return true;
  if (filter === "critical") return item.kind === "critical";
  if (filter === "warning") return item.kind === "warning";
  if (filter === "mesh") {
    return item.category === "coordinator" || item.category === "worker" || item.category === "job" || item.category === "benchmark";
  }
  return item.category === "security" || item.category === "settings";
}

export function NotificationsPanel({ online, onNavigateTarget }: Props) {
  const { items, dismissedCount, readSet, unreadCount, toastsEnabled } = useNotificationsSnapshot();
  const [filter, setFilter] = useState<FilterKind>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const counts = useMemo(
    () => ({
      all: items.length,
      critical: items.filter((n) => n.kind === "critical").length,
      warning: items.filter((n) => n.kind === "warning").length,
      mesh: items.filter((n) => matchesFilter(n, "mesh")).length,
      account: items.filter((n) => matchesFilter(n, "account")).length,
    }),
    [items],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (!matchesFilter(item, filter)) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.sourceLabel.toLowerCase().includes(q)
      );
    });
  }, [items, filter, searchQuery]);

  return (
    <div className="w-full px-4 py-5 sm:px-6 lg:px-8 lg:py-7 bg-white divide-y divide-[#EAECF0]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <div className="flex items-center gap-3.5 min-w-0">
          <CircuitLogoSvg size="36px" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-base font-extrabold text-[#101828] tracking-tight">
                Live Activity &amp; Notifications
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  online ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    online ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                  }`}
                />
                {online ? "Streaming Live" : "Coordinator Offline"}
              </span>
            </div>
            <p className="hidden md:block text-xs text-[#64748B] mt-0.5">
              High-signal cluster alerts, resource guardrails, job transitions, and security changes. Raw output streams live in{" "}
              <button
                type="button"
                onClick={() => onNavigateTarget({ type: "tab", tab: "logs" })}
                className="font-mono font-bold text-[#101828] underline underline-offset-2 hover:text-[#153026] cursor-pointer"
              >
                &gt;_ Logs
              </button>
              .
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#F2F4F7] px-2.5 py-1 font-mono text-[11px] font-bold text-[#101828]">
            {unreadCount} unread
          </span>

          <button
            type="button"
            onClick={() => setToastsEnabled(!toastsEnabled)}
            title={toastsEnabled ? "Mute floating toast popups" : "Enable floating toast popups"}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              toastsEnabled
                ? "border-[#E2E8F0] bg-[#F8FAFC] text-[#101828] hover:bg-[#F1F5F9]"
                : "border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#101828]"
            }`}
          >
            {toastsEnabled ? (
              <>
                <Bell className="h-3.5 w-3.5 text-[#153026]" />
                Toasts On
              </>
            ) : (
              <>
                <BellOff className="h-3.5 w-3.5" />
                Muted
              </>
            )}
          </button>

          <button
            type="button"
            onClick={markAllNotificationsRead}
            disabled={unreadCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-bold text-[#101828] hover:bg-[#F9FAFB] disabled:opacity-45 transition-colors cursor-pointer"
          >
            <Check className="h-3.5 w-3.5 text-emerald-600" />
            Mark all read
          </button>

          {readSet.size > 0 && items.some((i) => readSet.has(i.id)) && (
            <button
              type="button"
              onClick={clearReadNotifications}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-bold text-[#64748B] hover:text-[#101828] transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear read
            </button>
          )}

          {dismissedCount > 0 && (
            <button
              type="button"
              onClick={restoreDismissedNotifications}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-bold text-[#64748B] hover:text-[#101828] transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Restore ({dismissedCount})
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: `All Alerts (${counts.all})` },
              { id: "critical", label: `Critical (${counts.critical})` },
              { id: "warning", label: `Warnings (${counts.warning})` },
              { id: "mesh", label: `Jobs & Nodes (${counts.mesh})` },
              { id: "account", label: `Security & Settings (${counts.account})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? "bg-[#153026] text-white shadow-xs"
                    : "border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#101828] hover:border-[#CBD5E1]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative min-w-0 w-full sm:min-w-[220px] sm:flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#98A2B3]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by node, room, job, or event..."
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pl-8 pr-3 py-1.5 text-xs text-[#101828] placeholder:text-[#98A2B3] focus:border-[#101828] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Unified Activity Rows */}
      <div className="divide-y divide-[#F1F5F9]">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
            <p className="text-xs font-extrabold text-[#101828]">All caught up</p>
            <p className="text-xs text-[#64748B] mt-1">
              No activity notifications match this filter right now.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const isRead = readSet.has(item.id);
            return (
              <div
                key={item.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 transition-colors ${
                  isRead ? "opacity-75" : ""
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                      item.kind === "critical"
                        ? "bg-rose-50 text-rose-600 border-rose-200"
                        : item.kind === "warning"
                          ? "bg-amber-50 text-amber-600 border-amber-200"
                          : item.kind === "success"
                            ? "bg-[#B9F046]/20 text-[#153026] border-[#B9F046]/50"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                    }`}
                  >
                    {item.kind === "critical" ? (
                      <XCircle className="h-4 w-4" />
                    ) : item.kind === "warning" ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : item.kind === "success" ? (
                      <Sparkles className="h-4 w-4" />
                    ) : (
                      <Info className="h-4 w-4" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-[#101828]">{item.title}</span>
                      {!isRead && (
                        <span className="h-2 w-2 rounded-full bg-[#B9F046] ring-2 ring-[#153026]/20" />
                      )}
                      <span className="rounded bg-[#F2F4F7] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#475467]">
                        {item.sourceLabel}
                      </span>
                      <span className="font-mono text-[10px] text-[#98A2B3]">
                        {formatEventTime(item.ts)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B] leading-relaxed max-w-3xl break-words">
                      {item.detail}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {item.actionTarget && item.actionLabel && (
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationRead(item.id, true);
                        onNavigateTarget(item.actionTarget!);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2F4F7] hover:bg-[#E2E8F0] px-3 py-1.5 text-[11px] font-bold text-[#101828] transition-colors cursor-pointer"
                    >
                      <span>{item.actionLabel}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => markNotificationRead(item.id, !isRead)}
                    className="rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-[11px] font-semibold text-[#64748B] hover:text-[#101828] transition-colors cursor-pointer"
                  >
                    {isRead ? "Mark unread" : "Mark read"}
                  </button>

                  <button
                    type="button"
                    onClick={() => dismissNotification(item.id)}
                    title="Dismiss notification"
                    className="rounded-lg p-1.5 text-[#98A2B3] hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
