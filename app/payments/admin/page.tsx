"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";

type PaymentSession = {
  id: number; member_id: number; plan_id: number;
  khalti_pidx: string | null; amount: number; status: string;
  payment_method: string; verified_at: string | null; created_at: string;
  member_name?: string; plan_name?: string;
};

export default function AdminPaymentsPage() {
  const [sessions, setSessions] = useState<PaymentSession[]>([]);
  const [filter, setFilter] = useState("all");

  const getToken = () => localStorage.getItem("token");

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    const token = getToken();
    if (!token) return;
    const res = await fetch("/api/payments/admin", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setSessions(await res.json());
  };

  const refreshStatus = async (pidx: string) => {
    const token = getToken();
    const res = await fetch("/api/payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ pidx }),
    });
    if (res.ok) loadSessions();
  };

  const filtered = filter === "all" ? sessions : sessions.filter((s) => s.status === filter);

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700",
    completed: "bg-green-100 text-green-700",
    failed: "bg-red-100 text-red-700",
    cancelled: "bg-zinc-100 text-zinc-500",
  };

  return (
    <AppShell>
      <div className="p-6 max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Payment Sessions</h1>

        <div className="flex gap-2 mb-4 flex-wrap">
          {["all", "pending", "completed", "failed", "cancelled"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-sm rounded-full font-medium capitalize ${
                filter === f ? "bg-primary text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium">ID</th>
                <th className="text-left px-4 py-3 font-medium">Member</th>
                <th className="text-left px-4 py-3 font-medium">Plan</th>
                <th className="text-left px-4 py-3 font-medium">Amount</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Method</th>
                <th className="text-left px-4 py-3 font-medium">Date</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} className="border-b hover:bg-zinc-50">
                  <td className="px-4 py-3 text-zinc-400 text-xs">#{s.id}</td>
                  <td className="px-4 py-3 font-medium">{s.member_name || `#${s.member_id}`}</td>
                  <td className="px-4 py-3 text-zinc-500">{s.plan_name || `#${s.plan_id}`}</td>
                  <td className="px-4 py-3 font-medium">NPR {s.amount.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColors[s.status] || "bg-zinc-100"}`}>
                      {s.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-zinc-500">{s.payment_method}</td>
                  <td className="px-4 py-3 text-zinc-400 text-xs">{new Date(s.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right">
                    {s.status === "pending" && s.khalti_pidx && (
                      <button
                        onClick={() => refreshStatus(s.khalti_pidx!)}
                        className="px-3 py-1 text-xs bg-primary text-white rounded-lg hover:bg-primary-hover"
                      >
                        Refresh
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-zinc-400">No sessions found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
