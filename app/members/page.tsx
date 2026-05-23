"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AppShell from "@/components/AppShell";

type Member = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  created_at: string;
  subscription_status?: string;
  plan_name?: string;
};

export default function MembersPage() {
  return (
    <Suspense fallback={<AppShell><div className="p-6 text-zinc-400">Loading...</div></AppShell>}>
      <MembersPageContent />
    </Suspense>
  );
}

function MembersPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(searchParams.get("add") === "1");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [member, setMember] = useState<{ role: string } | null>(null);

  const getToken = () => localStorage.getItem("token");

  useEffect(() => {
    const m = localStorage.getItem("member");
    if (m) setMember(JSON.parse(m));
    loadMembers();
  }, [filter]);

  const loadMembers = async (q?: string) => {
    const token = getToken();
    if (!token) { router.push("/login"); return; }
    const url = q ? `/api/members?search=${q}` : "/api/members";
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) {
      let data = await res.json();

      // Enrich with subscription info
      const subsRes = await fetch("/api/subscriptions", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (subsRes.ok) {
        const subs = await subsRes.json();
        data = data.map((m: Member) => {
          const memberSubs = subs.filter((s: { member_id: number; status: string; plan_name: string }) => s.member_id === m.id);
          const active = memberSubs.find((s: { status: string }) => s.status === "active");
          return {
            ...m,
            subscription_status: active ? "active" : memberSubs.length > 0 ? "expired" : "none",
            plan_name: active?.plan_name || memberSubs[0]?.plan_name || null,
          };
        });
      }

      if (filter !== "all") {
        data = data.filter((m: Member) => m.subscription_status === filter);
      }

      setMembers(data);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    const res = await fetch("/api/members", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowForm(false);
      setForm({ name: "", email: "", phone: "", password: "" });
      loadMembers();
    }
  };

  const filters = [
    { key: "all", label: "All" },
    { key: "active", label: "Active" },
    { key: "expired", label: "Expired" },
    { key: "none", label: "Pending" },
  ];

  return (
    <AppShell>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Members</h1>
          {member?.role === "admin" && (
            <button
              onClick={() => setShowForm(!showForm)}
              className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover"
            >
              + Add Member
            </button>
          )}
        </div>

        {showForm && (
          <form onSubmit={handleAdd} className="bg-white rounded-xl border p-4 mb-6 grid grid-cols-4 gap-3">
            <input type="text" placeholder="Name" required value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input type="email" placeholder="Email" required value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input type="tel" placeholder="Phone" value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input type="password" placeholder="Password" required value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <button type="submit" className="col-span-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium">
              Create Member
            </button>
          </form>
        )}

        <div className="flex items-center gap-3 mb-4">
          <input
            type="text"
            placeholder="Search members..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              loadMembers(e.target.value);
            }}
            className="flex-1 px-3 py-2 border rounded-lg text-sm"
          />
        </div>

        <div className="flex gap-2 mb-4 flex-wrap">
          {filters.map((f) => (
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

        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Name</th>
                <th className="text-left px-4 py-3 font-medium">Email</th>
                <th className="text-left px-4 py-3 font-medium">Phone</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Plan</th>
                <th className="text-left px-4 py-3 font-medium">Joined</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-b hover:bg-zinc-50">
                  <td className="px-4 py-3 font-medium">{m.name}</td>
                  <td className="px-4 py-3 text-zinc-500">{m.email}</td>
                  <td className="px-4 py-3 text-zinc-500">{m.phone || "—"}</td>
                  <td className="px-4 py-3">
                    <SubscriptionBadge status={m.subscription_status} />
                  </td>
                  <td className="px-4 py-3 text-zinc-500">{m.plan_name || "—"}</td>
                  <td className="px-4 py-3 text-zinc-400 text-xs">{m.created_at?.split('T')[0]}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => router.push(`/members/${m.id}`)}
                      className="px-3 py-1 text-xs font-medium text-primary border border-primary/30 rounded-lg hover:bg-primary/5"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
              {members.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-zinc-400">No members found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}

function SubscriptionBadge({ status }: { status?: string }) {
  const styles: Record<string, string> = {
    active: "bg-green-100 text-green-700",
    expired: "bg-red-100 text-red-700",
    none: "bg-zinc-100 text-zinc-500",
  };
  const labels: Record<string, string> = {
    active: "Active",
    expired: "Expired",
    none: "Pending",
  };
  const s = styles[status || "none"] || styles.none;
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${s}`}>
      {labels[status || "none"]}
    </span>
  );
}
