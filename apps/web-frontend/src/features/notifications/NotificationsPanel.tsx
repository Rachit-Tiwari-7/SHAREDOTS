"use client";

import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Info,
  RefreshCw,
  Server,
  Trash2,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { formatHeartbeatAge } from "@/lib/format";
import type { LiveJob, LiveWorker } from "@/lib/types";

interface Props {
  jobs: LiveJob[];
  workers: LiveWorker[];
  online: boolean;
  onNavigateTab: (tab: "overview" | "processes" | "firewall" | "logs") => void;
}

type FilterKind = "all" | "critical" | "warning" | "info";

interface MeshNotification {
  id: string;
  kind: "critical" | "warning" | "info";
  title: string;
  detail: string;
  timestamp: string;
  actionLabel?: string;
  actionTab?: "overview" | "processes" | "firewall" | "logs";
}

export function NotificationsPanel({ jobs, workers, online, onNavigateTab }: Props) {
  const [filter, setFilter] = useState<FilterKind>("all");
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);

  const notifications = useMemo<MeshNotification[]>(() => {
    const items: MeshNotification[] = [];

    if (!online) {
      items.push({
        id: "coord-offline",
        kind: "critical",
        title: "Coordinator telemetry unreachable",
        detail:
          "Unable to poll the Sharedots Coordinator endpoint. Check that apps/coordinator is running on port 4000 or verify your endpoint in Settings.",
        timestamp: "Just now",
        actionLabel: "Open Live Logs",
        actionTab: "logs",
      });
    }

    for (const job of jobs) {
      if (job.status === "failed") {
        items.push({
          id: `job-fail-${job.jobId}`,
          kind: "critical",
          title: `Job failed: ${job.name}`,
          detail:
            job.errorMessage ||
            `Job ${job.jobId} (${job.runtime}) exited with error${job.errorCode ? ` [${job.errorCode}]` : ""}.`,
          timestamp: job.completedAt ? new Date(job.completedAt).toLocaleTimeString() : "Recent",
          actionLabel: "Inspect Processes",
          actionTab: "processes",
        });
      }
    }

    for (const w of workers) {
      if (w.status === "offline") {
        items.push({
          id: `worker-off-${w.workerId}`,
          kind: "warning",
          title: `Worker offline: ${w.capabilities.hostname || w.workerId}`,
          detail: `Last heartbeat ${formatHeartbeatAge(w.lastHeartbeatAt)}. In-flight tasks are re-queued automatically after the 15s watchdog window.`,
          timestamp: formatHeartbeatAge(w.lastHeartbeatAt),
          actionLabel: "View Fleet",
          actionTab: "firewall",
        });
      }
    }

    // Include baseline operational notices when no live failures exist
    if (items.length === 0) {
      items.push(
        {
          id: "mesh-watchdog",
          kind: "info",
          title: "15s heartbeat watchdog active",
          detail:
            "All registered worker nodes are reporting within threshold. Any SIGKILL or disconnect triggers automatic sibling task recovery.",
          timestamp: "Active",
          actionLabel: "View Overview",
          actionTab: "overview",
        },
        {
          id: "mesh-hmac",
          kind: "info",
          title: "HMAC-SHA256 room verification enabled",
          detail:
            "Task manifests and MsgPack control-plane frames are cryptographically signed with your active room secret.",
          timestamp: "Active",
          actionLabel: "View Rooms",
          actionTab: "firewall",
        },
      );
    }

    return items.filter((item) => !dismissedIds.includes(item.id));
  }, [jobs, workers, online, dismissedIds]);

  const filtered = notifications.filter((n) => (filter === "all" ? true : n.kind === filter));
  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const markAllRead = () => setReadIds(notifications.map((n) => n.id));
  const toggleRead = (id: string) =>
    setReadIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const dismiss = (id: string) => setDismissedIds((prev) => [...prev, id]);

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#153026] text-[#B9F046]">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold text-[#101828]">Mesh Notifications</h1>
            <p className="text-xs text-[#64748B]">
              Real-time Coordinator alerts, worker watchdog events, and task failure notices.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#F2F4F7] px-2.5 py-1 font-mono text-[11px] font-bold text-[#101828]">
            {unreadCount} unread
          </span>
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-bold text-[#101828] hover:bg-[#F9FAFB] transition-colors cursor-pointer"
          >
            <Check className="h-3.5 w-3.5 text-emerald-600" />
            Mark all read
          </button>
          {dismissedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setDismissedIds([])}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-bold text-[#64748B] hover:text-[#101828] transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Restore
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "all", label: "All Events" },
            { id: "critical", label: "Critical" },
            { id: "warning", label: "Warnings" },
            { id: "info", label: "Mesh Info" },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                active
                  ? "bg-[#153026] text-white shadow-xs"
                  : "border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#101828]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-white p-10 text-center shadow-xs">
            <CheckCircle2 className="h-7 w-7 text-emerald-500 mb-2" />
            <p className="text-xs font-extrabold text-[#101828]">All caught up</p>
            <p className="text-xs text-[#64748B] mt-1">
              No notifications match this filter right now.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const isRead = readIds.includes(item.id);
            return (
              <div
                key={item.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border bg-white p-4 shadow-xs transition-all ${
                  isRead ? "border-[#E2E8F0] opacity-75" : "border-[#CBD5E1]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      item.kind === "critical"
                        ? "bg-rose-50 text-rose-600 border border-rose-200"
                        : item.kind === "warning"
                          ? "bg-amber-50 text-amber-600 border border-amber-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    }`}
                  >
                    {item.kind === "critical" ? (
                      <XCircle className="h-4 w-4" />
                    ) : item.kind === "warning" ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <Info className="h-4 w-4" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-[#101828]">{item.title}</span>
                      {!isRead && <span className="h-2 w-2 rounded-full bg-[#B9F046] ring-2 ring-[#153026]/20" />}
                      <span className="font-mono text-[10px] text-[#98A2B3]">{item.timestamp}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B] leading-relaxed max-w-2xl">
                      {item.detail}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {item.actionTab && item.actionLabel && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab(item.actionTab!)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2F4F7] hover:bg-[#E2E8F0] px-3 py-1.5 text-[11px] font-bold text-[#101828] transition-colors cursor-pointer"
                    >
                      <Server className="h-3 w-3" />
                      {item.actionLabel}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleRead(item.id)}
                    title={isRead ? "Mark unread" : "Mark read"}
                    className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:bg-[#F9FAFB] hover:text-[#101828] cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => dismiss(item.id)}
                    title="Dismiss"
                    className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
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
