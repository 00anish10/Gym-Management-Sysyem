"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";

type Notification = {
  id: number; type: string; title: string; message: string | null;
  severity: string; is_read: number; created_at: string;
};

const severityColors: Record<string, string> = {
  info: "bg-blue-100 text-blue-700",
  warning: "bg-yellow-100 text-yellow-700",
  error: "bg-red-100 text-red-700",
  success: "bg-green-100 text-green-700",
};

const typeIcons: Record<string, string> = {
  expiry: "⏰",
  payment: "💰",
  equipment: "🔧",
  checkin: "✅",
  member: "👤",
  system: "🔔",
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState("all");

  const getToken = () => localStorage.getItem("token");

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    const token = getToken();
    if (!token) return;
    const res = await fetch("/api/notifications", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setNotifications(data);
      setUnreadCount(data.filter((n: Notification) => !n.is_read).length);
    }
  };

  const markRead = async (id?: number) => {
    const token = getToken();
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(id ? { id, is_read: true } : { is_read: true }),
    });
    loadNotifications();
  };

  const filtered = filter === "all"
    ? notifications
    : filter === "unread"
    ? notifications.filter((n) => !n.is_read)
    : notifications.filter((n) => n.type === filter);

  return (
    <AppShell>
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">
            Notifications
            {unreadCount > 0 && (
              <span className="ml-2 text-sm bg-danger text-white px-2 py-0.5 rounded-full font-medium align-middle">
                {unreadCount} new
              </span>
            )}
          </h1>
          {unreadCount > 0 && (
            <button
              onClick={() => markRead()}
              className="text-sm text-primary hover:underline"
            >
              Mark all read
            </button>
          )}
        </div>

        <div className="flex gap-2 mb-4 flex-wrap">
          {[
            { key: "all", label: "All" },
            { key: "unread", label: "Unread" },
            { key: "expiry", label: "Expiries" },
            { key: "payment", label: "Payments" },
            { key: "equipment", label: "Equipment" },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 text-sm rounded-full font-medium transition-colors ${
                filter === f.key
                  ? "bg-primary text-white"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-12 text-zinc-400">
            <p className="text-3xl mb-2">🔔</p>
            <p>No notifications</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((n) => {
              const isExpired = n.type === "expiry" && n.severity === "error";
              return (
                <div
                  key={n.id}
                  className={`bg-white rounded-xl border p-4 flex items-start gap-4 transition-colors ${
                    !n.is_read ? "ring-1 ring-primary/20 bg-primary/[0.02]" : ""
                  } ${isExpired ? "border-l-4 border-l-red-500" : ""}`}
                >
                  <span className="text-xl">{typeIcons[n.type] || "🔔"}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`text-sm ${!n.is_read ? "font-semibold" : ""}`}>{n.title}</p>
                        {n.message && <p className="text-xs text-zinc-500 mt-0.5">{n.message}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${severityColors[n.severity] || severityColors.info}`}>
                          {n.severity}
                        </span>
                        <span className="text-xs text-zinc-400 whitespace-nowrap">
                          {new Date(n.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  {!n.is_read && (
                    <button
                      onClick={() => markRead(n.id)}
                      className="text-xs text-primary hover:underline shrink-0"
                    >
                      Dismiss
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
