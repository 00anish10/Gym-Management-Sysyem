"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";

type Stats = {
  totalMembers: number;
  activeSubscriptions: number;
  todayCheckins: number;
  totalRevenue: number;
  planDistribution: { name: string; count: number }[];
  recentCheckins: { id: number; member_name: string; check_in_time: string }[];
  expiringSubscriptions: {
    id: number; member_name: string; plan_name: string; end_date: string;
  }[];
  todayNewMembers: number;
  pendingCheckouts: number;
};

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) { router.push("/login"); return; }

    fetch("/api/stats", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        setStats(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router]);

  const quickActions = [
    { label: "New Member", href: "/members?add=1", color: "bg-blue-500" },
    { label: "Check-In", href: "/checkin", color: "bg-green-500" },
    { label: "Assign Plan", href: "/members", color: "bg-purple-500" },
    { label: "Add Equipment", href: "/equipment?add=1", color: "bg-orange-500" },
    { label: "View Attendance", href: "/attendance", color: "bg-teal-500" },
    { label: "Notifications", href: "/notifications", color: "bg-pink-500" },
  ];

  const barMax = Math.max(
    ...(stats?.planDistribution?.map((p) => p.count) || [1]),
    1
  );

  return (
    <AppShell>
      <div className="p-6 max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

        {loading ? (
          <div className="text-zinc-400">Loading...</div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard title="Total Members" value={stats?.totalMembers ?? "—"} />
              <StatCard title="Active Subscriptions" value={stats?.activeSubscriptions ?? "—"} color="text-green-600" />
              <StatCard title="Today Check-Ins" value={stats?.todayCheckins ?? "—"} color="text-blue-600" />
              <StatCard title="Monthly Revenue" value={`$${stats?.totalRevenue?.toFixed(2) ?? "—"}`} color="text-purple-600" />
              <StatCard title="Today New Members" value={stats?.todayNewMembers ?? "—"} color="text-cyan-600" />
              <StatCard title="Pending Check-Outs" value={stats?.pendingCheckouts ?? "—"} color="text-amber-600" />
              <StatCard title="Expiring Soon" value={stats?.expiringSubscriptions?.length ?? "—"} color="text-red-600" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              <div className="lg:col-span-2 bg-white rounded-xl border p-5">
                <h2 className="font-semibold mb-4">Quick Actions</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {quickActions.map((a) => (
                    <button
                      key={a.label}
                      onClick={() => router.push(a.href)}
                      className={`${a.color} text-white rounded-lg px-4 py-3 text-sm font-medium hover:opacity-90 transition-opacity`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl border p-5">
                <h2 className="font-semibold mb-4">Plan Distribution</h2>
                {stats?.planDistribution && stats.planDistribution.length > 0 ? (
                  <div className="space-y-3">
                    {stats.planDistribution.map((p) => (
                      <div key={p.name}>
                        <div className="flex justify-between text-sm mb-1">
                          <span>{p.name}</span>
                          <span className="font-medium">{p.count}</span>
                        </div>
                        <div className="w-full bg-zinc-100 rounded-full h-2">
                          <div
                            className="bg-primary rounded-full h-2 transition-all"
                            style={{ width: `${(p.count / barMax) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-zinc-400">No active plans</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border p-5">
                <h2 className="font-semibold mb-4">Recent Check-Ins</h2>
                {stats?.recentCheckins?.length ? (
                  <ul className="space-y-2">
                    {stats.recentCheckins.map((c) => (
                      <li key={c.id} className="text-sm flex justify-between items-center py-1.5 border-b last:border-0">
                        <span className="font-medium">{c.member_name}</span>
                        <span className="text-zinc-400 text-xs">
                          {new Date(c.check_in_time).toLocaleTimeString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-zinc-400 py-4 text-center">No check-ins today</p>
                )}
              </div>

              <div className="bg-white rounded-xl border p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold">Expiring Memberships</h2>
                  <span className="text-xs bg-red-50 text-red-600 px-2 py-1 rounded-full font-medium">
                    {stats?.expiringSubscriptions?.length ?? 0} expiring
                  </span>
                </div>
                {stats?.expiringSubscriptions?.length ? (
                  <ul className="space-y-2">
                    {stats.expiringSubscriptions.map((s) => (
                      <li key={s.id} className="text-sm flex justify-between items-center py-1.5 border-b last:border-0">
                        <div>
                          <p className="font-medium">{s.member_name}</p>
                          <p className="text-zinc-400 text-xs">{s.plan_name}</p>
                        </div>
                        <span className="text-amber-600 text-xs font-medium">{s.end_date}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-zinc-400 py-4 text-center">No memberships expiring soon</p>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

function StatCard({ title, value, color = "text-zinc-900" }: { title: string; value: string | number; color?: string }) {
  return (
    <div className="bg-white rounded-xl border p-4">
      <p className="text-sm text-zinc-500 mb-1">{title}</p>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
  );
}
