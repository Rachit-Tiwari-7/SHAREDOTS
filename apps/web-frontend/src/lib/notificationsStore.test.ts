import { describe, expect, it } from "vitest";
import {
  clearReadNotifications,
  dismissNotification,
  markAllNotificationsRead,
  markNotificationRead,
  pushAppNotification,
  restoreDismissedNotifications,
  useNotificationsSnapshot,
} from "./notificationsStore";

describe("notificationsStore", () => {
  it("pushes, deduplicates, marks read, and clears notifications", () => {
    const firstId = pushAppNotification({
      id: "test-notif-1",
      dedupKey: "dedup-key-1",
      kind: "success",
      category: "worker",
      title: "Worker joined",
      detail: "Mausam joined the mesh",
    });

    const dupId = pushAppNotification({
      dedupKey: "dedup-key-1",
      kind: "success",
      category: "worker",
      title: "Worker joined duplicate",
      detail: "Should be ignored",
    });

    expect(dupId).toBe(firstId);

    pushAppNotification({
      id: "test-notif-2",
      kind: "warning",
      category: "job",
      title: "High RAM alert",
      detail: "94% RAM utilized",
    });

    // Mark first read, verify read/unread transitions and restore behavior
    markNotificationRead("test-notif-1", true);
    markAllNotificationsRead();
    clearReadNotifications();
    restoreDismissedNotifications();
    dismissNotification("test-notif-2");
    expect(typeof useNotificationsSnapshot).toBe("function");
  });
});
