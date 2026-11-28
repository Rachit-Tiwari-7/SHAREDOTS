"use client";

import { useSyncExternalStore } from "react";

export type NotificationKind = "critical" | "warning" | "success" | "info";

export type NotificationCategory =
  | "coordinator"
  | "worker"
  | "job"
  | "benchmark"
  | "security"
  | "settings"
  | "log";

export type NotificationNavTarget =
  | { type: "tab"; tab: "overview" | "processes" | "firewall" | "jobs" | "workspace" | "benchmarks" | "logs" }
  | {
      type: "sidebar";
      nav:
        | "account"
        | "sessions"
        | "finances"
        | "settings"
        | "help"
        | "notifications"
        | "workspace"
        | "workspace-guide";
    };

export interface AppNotification {
  id: string;
  ts: number;
  kind: NotificationKind;
  category: NotificationCategory;
  title: string;
  detail: string;
  sourceLabel: string;
  actionLabel?: string;
  actionTarget?: NotificationNavTarget;
  /** True when the event represents an interactive state or newly observed transition suitable for toast popup */
  toastable?: boolean;
}

export interface PushNotificationInput {
  id?: string;
  ts?: number;
  kind: NotificationKind;
  category: NotificationCategory;
  title: string;
  detail: string;
  sourceLabel?: string;
  actionLabel?: string;
  actionTarget?: NotificationNavTarget;
  dedupKey?: string;
  toastable?: boolean;
}

interface NotificationsState {
  items: AppNotification[];
  readIds: string[];
  dismissedIds: string[];
  toastsEnabled: boolean;
  recentToastIds: string[];
}

const MAX_ITEMS = 150;
const STORAGE_KEY_READ = "sharedots.notifications.readIds.v1";
const STORAGE_KEY_DISMISSED = "sharedots.notifications.dismissedIds.v1";
const STORAGE_KEY_TOASTS = "sharedots.notifications.toastsEnabled.v1";

function loadStoredArray(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string").slice(-300) : [];
  } catch {
    return [];
  }
}

function loadToastsPref(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_TOASTS);
    return raw === "false" ? false : true;
  } catch {
    return true;
  }
}

function saveStoredArray(key: string, values: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(values.slice(-300)));
  } catch {
    // ignore storage errors
  }
}

const state: NotificationsState = {
  items: [],
  readIds: [],
  dismissedIds: [],
  toastsEnabled: true,
  recentToastIds: [],
};

let hydrated = false;
const dedupIndex = new Map<string, string>();
const listeners = new Set<() => void>();
let snapshotCache: NotificationsState | null = null;

function ensureHydrated() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  state.readIds = loadStoredArray(STORAGE_KEY_READ);
  state.dismissedIds = loadStoredArray(STORAGE_KEY_DISMISSED);
  state.toastsEnabled = loadToastsPref();
}

function emit() {
  snapshotCache = {
    items: [...state.items],
    readIds: [...state.readIds],
    dismissedIds: [...state.dismissedIds],
    toastsEnabled: state.toastsEnabled,
    recentToastIds: [...state.recentToastIds],
  };
  for (const listener of listeners) {
    listener();
  }
}

function getSnapshot(): NotificationsState {
  ensureHydrated();
  if (!snapshotCache) {
    snapshotCache = {
      items: [...state.items],
      readIds: [...state.readIds],
      dismissedIds: [...state.dismissedIds],
      toastsEnabled: state.toastsEnabled,
      recentToastIds: [...state.recentToastIds],
    };
  }
  return snapshotCache;
}

const SERVER_SNAPSHOT: NotificationsState = {
  items: [],
  readIds: [],
  dismissedIds: [],
  toastsEnabled: true,
  recentToastIds: [],
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const DEFAULT_SOURCE_LABEL: Record<NotificationCategory, string> = {
  coordinator: "COORDINATOR",
  worker: "WORKER",
  job: "JOBS",
  benchmark: "BENCHMARK",
  security: "SECURITY",
  settings: "SETTINGS",
  log: "DAEMON LOG",
};

/** Push a live activity notification into the global dashboard notification stream. */
export function pushAppNotification(input: PushNotificationInput): string {
  ensureHydrated();
  const ts = input.ts ?? Date.now();
  const dedup = input.dedupKey || input.id;
  if (dedup) {
    const existingId = dedupIndex.get(dedup);
    // Avoid re-emitting identical dedupKey while already recorded in session
    if (existingId !== undefined) {
      return existingId;
    }
  }

  const id =
    input.id ||
    `${input.category}-${ts}-${Math.random().toString(36).slice(2, 7)}`;

  if (dedup) {
    dedupIndex.set(dedup, id);
  }

  // If this deterministic ID already exists, skip creating duplicate
  if (state.items.some((item) => item.id === id)) {
    return id;
  }

  const item: AppNotification = {
    id,
    ts,
    kind: input.kind,
    category: input.category,
    title: input.title,
    detail: input.detail,
    sourceLabel: input.sourceLabel || DEFAULT_SOURCE_LABEL[input.category],
    actionLabel: input.actionLabel,
    actionTarget: input.actionTarget,
    toastable: input.toastable ?? true,
  };

  state.items = [item, ...state.items].slice(0, MAX_ITEMS);

  if (item.toastable && !state.dismissedIds.includes(id) && !state.readIds.includes(id)) {
    // Show only the latest high-signal toast at a time so alerts never stack into spam
    state.recentToastIds = [id];
  }

  emit();
  return id;
}

export function markNotificationRead(id: string, read = true) {
  ensureHydrated();
  if (read) {
    if (!state.readIds.includes(id)) {
      state.readIds = [...state.readIds, id];
      saveStoredArray(STORAGE_KEY_READ, state.readIds);
    }
    state.recentToastIds = state.recentToastIds.filter((x) => x !== id);
  } else {
    state.readIds = state.readIds.filter((x) => x !== id);
    saveStoredArray(STORAGE_KEY_READ, state.readIds);
  }
  emit();
}

export function markAllNotificationsRead() {
  ensureHydrated();
  const visibleIds = state.items
    .filter((i) => !state.dismissedIds.includes(i.id))
    .map((i) => i.id);
  const merged = Array.from(new Set([...state.readIds, ...visibleIds]));
  state.readIds = merged;
  state.recentToastIds = [];
  saveStoredArray(STORAGE_KEY_READ, state.readIds);
  emit();
}

export function dismissNotification(id: string) {
  ensureHydrated();
  if (!state.dismissedIds.includes(id)) {
    state.dismissedIds = [...state.dismissedIds, id];
    saveStoredArray(STORAGE_KEY_DISMISSED, state.dismissedIds);
  }
  state.recentToastIds = state.recentToastIds.filter((x) => x !== id);
  emit();
}

export function clearReadNotifications() {
  ensureHydrated();
  const readSet = new Set(state.readIds);
  const newlyDismissed = state.items.filter((i) => readSet.has(i.id)).map((i) => i.id);
  state.dismissedIds = Array.from(new Set([...state.dismissedIds, ...newlyDismissed]));
  saveStoredArray(STORAGE_KEY_DISMISSED, state.dismissedIds);
  emit();
}

export function restoreDismissedNotifications() {
  ensureHydrated();
  state.dismissedIds = [];
  saveStoredArray(STORAGE_KEY_DISMISSED, []);
  emit();
}

export function dismissToast(id: string) {
  state.recentToastIds = state.recentToastIds.filter((x) => x !== id);
  emit();
}

export function setToastsEnabled(enabled: boolean) {
  ensureHydrated();
  state.toastsEnabled = enabled;
  if (!enabled) {
    state.recentToastIds = [];
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY_TOASTS, String(enabled));
    } catch {
      // ignore
    }
  }
  emit();
}

/** Reactive subscription hook to global Sharedots notifications and unread counters. */
export function useNotificationsSnapshot() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT);
  const dismissedSet = new Set(snap.dismissedIds);
  const readSet = new Set(snap.readIds);
  const visibleItems = snap.items.filter((item) => !dismissedSet.has(item.id));
  const unreadCount = visibleItems.filter((item) => !readSet.has(item.id)).length;
  const activeToasts = snap.toastsEnabled
    ? snap.recentToastIds
        .map((id) => visibleItems.find((item) => item.id === id))
        .filter((item): item is AppNotification => Boolean(item))
    : [];

  return {
    items: visibleItems,
    allItemsCount: snap.items.length,
    dismissedCount: snap.dismissedIds.length,
    readSet,
    unreadCount,
    toastsEnabled: snap.toastsEnabled,
    activeToasts,
  };
}
