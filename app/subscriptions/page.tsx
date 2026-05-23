"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";

type Plan = {
  id: number; name: string; duration_days: number;
  price: number; description: string; features: string | null; is_active: number;
};

type Transaction = {
  id: number; member_name: string; plan_name: string | null;
  amount: number; payment_method: string; status: string; created_at: string;
};

export default function SubscriptionsPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [member, setMember] = useState<{ id: number; role: string } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", duration_days: "", price: "", description: "", features: "" });
  const [paying, setPaying] = useState<number | null>(null);
  const [paymentError, setPaymentError] = useState("");

  const getToken = () => localStorage.getItem("token");

  useEffect(() => {
    const m = localStorage.getItem("member");
    if (m) setMember(JSON.parse(m));
    loadData();
  }, []);

  const loadData = async () => {
    const token = getToken();
    if (!token) return;
    const [plansRes, txnsRes] = await Promise.all([
      fetch("/api/subscription-plans", { headers: { Authorization: `Bearer ${token}` } }),
      fetch("/api/transactions", { headers: { Authorization: `Bearer ${token}` } }),
    ]);
    if (plansRes.ok) setPlans(await plansRes.json());
    if (txnsRes.ok) setTransactions(await txnsRes.json());
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    const res = await fetch("/api/subscription-plans", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        ...form,
        duration_days: Number(form.duration_days),
        price: Number(form.price),
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setForm({ name: "", duration_days: "", price: "", description: "", features: "" });
      loadData();
    }
  };

  const payWithKhalti = async (planId: number) => {
    setPaying(planId);
    setPaymentError("");
    const token = getToken();

    try {
      const res = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ plan_id: planId }),
      });

      const data = await res.json();
      if (!res.ok) {
        setPaymentError(data.error || "Failed to initiate payment");
        setPaying(null);
        return;
      }

      window.location.href = data.payment_url;
    } catch {
      setPaymentError("Payment service unreachable");
      setPaying(null);
    }
  };

  const planFeatures: Record<string, string[]> = {
    "Monthly": ["Full gym access", "Locker room", "1 free session with trainer"],
    "Quarterly": ["Full gym access", "Locker room", "4 free sessions", "Nutrition plan"],
    "Yearly": ["Full gym access", "Locker room", "Unlimited trainer sessions", "Nutrition plan", "Sauna access"],
    "Day Pass": ["One day gym access", "Locker room"],
  };

  const canPurchase = (member?.role === "member" || member?.role === "admin");

  return (
    <AppShell>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Plans & Billing</h1>
          <div className="flex gap-3">
            {member?.role === "admin" && (
              <>
                <button
                  onClick={() => window.location.href = "/payments/admin"}
                  className="px-4 py-2 border text-sm font-medium rounded-lg hover:bg-zinc-50"
                >
                  Payment Sessions
                </button>
                <button
                  onClick={() => setShowForm(!showForm)}
                  className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover"
                >
                  + Add Plan
                </button>
              </>
            )}
          </div>
        </div>

        {paymentError && (
          <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">{paymentError}</div>
        )}

        {showForm && (
          <form onSubmit={handleAdd} className="bg-white rounded-xl border p-4 mb-6 grid grid-cols-2 gap-3">
            <input type="text" placeholder="Plan name" required value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input type="number" placeholder="Duration (days)" required value={form.duration_days}
              onChange={(e) => setForm({ ...form, duration_days: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input type="number" step="0.01" placeholder="Price" required value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input type="text" placeholder="Description" value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <textarea placeholder="Features (comma separated)" value={form.features}
              onChange={(e) => setForm({ ...form, features: e.target.value })}
              className="col-span-2 px-3 py-2 border rounded-lg text-sm" />
            <button type="submit" className="col-span-2 py-2 bg-green-600 text-white rounded-lg text-sm font-medium">Create Plan</button>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-8">
          {plans.map((p) => {
            const features = p.features ? p.features.split(",") : planFeatures[p.name] || [];
            const isPopular = p.name === "Quarterly";
            return (
              <div key={p.id} className={`bg-white rounded-xl border p-5 flex flex-col relative ${
                isPopular ? "ring-2 ring-primary" : ""
              }`}>
                {isPopular && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-medium px-3 py-0.5 rounded-full">
                    Popular
                  </span>
                )}
                <h3 className="font-bold text-lg mb-1">{p.name}</h3>
                <p className="text-3xl font-bold text-primary mb-1">NPR {p.price}</p>
                <p className="text-sm text-zinc-500 mb-4">{p.duration_days} day{p.duration_days !== 1 ? "s" : ""}</p>
                {p.description && <p className="text-sm text-zinc-600 mb-3">{p.description}</p>}
                <ul className="space-y-2 text-sm text-zinc-600 flex-1 mb-4">
                  {features.map((f: string, i: number) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className="text-green-500">✓</span> {f.trim()}
                    </li>
                  ))}
                </ul>
                {canPurchase && (
                  <button
                    onClick={() => payWithKhalti(p.id)}
                    disabled={paying === p.id}
                    className="w-full py-2.5 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {paying === p.id ? (
                      "Processing..."
                    ) : (
                      <>
                        <span>Pay with Khalti</span>
                        <svg className="w-5 h-5" viewBox="0 0 40 40" fill="none">
                          <rect width="40" height="40" rx="8" fill="white" fillOpacity="0.2"/>
                          <path d="M20 8L28 16L20 24L12 16L20 8Z" fill="white"/>
                        </svg>
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold text-lg mb-4">Transaction History</h2>
          {transactions.length === 0 ? (
            <p className="text-sm text-zinc-400">No transactions yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="pb-3 pr-4 font-medium">Date</th>
                    <th className="pb-3 pr-4 font-medium">Member</th>
                    <th className="pb-3 pr-4 font-medium">Plan</th>
                    <th className="pb-3 pr-4 font-medium">Amount</th>
                    <th className="pb-3 pr-4 font-medium">Method</th>
                    <th className="pb-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => (
                    <tr key={t.id} className="border-b last:border-0">
                      <td className="py-3 pr-4 text-zinc-400 text-xs">{new Date(t.created_at).toLocaleDateString()}</td>
                      <td className="py-3 pr-4 font-medium">{t.member_name}</td>
                      <td className="py-3 pr-4 text-zinc-500">{t.plan_name || "—"}</td>
                      <td className="py-3 pr-4 font-medium">NPR {t.amount.toFixed(2)}</td>
                      <td className="py-3 pr-4 text-zinc-500 capitalize">{t.payment_method || "—"}</td>
                      <td className="py-3">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          t.status === "completed" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                        }`}>{t.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
