"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AppShell from "@/components/AppShell";

type Equipment = {
  id: number; name: string; category: string | null;
  condition: string; purchase_date: string | null;
  service_due_date: string | null; last_service_date: string | null;
  notes: string | null; created_at: string;
};

const conditionColors: Record<string, string> = {
  new: "bg-green-100 text-green-700",
  good: "bg-blue-100 text-blue-700",
  fair: "bg-yellow-100 text-yellow-700",
  worn: "bg-orange-100 text-orange-700",
  broken: "bg-red-100 text-red-700",
};

export default function EquipmentPage() {
  return (
    <Suspense fallback={<AppShell><div className="p-6 text-zinc-400">Loading...</div></AppShell>}>
      <EquipmentPageContent />
    </Suspense>
  );
}

function EquipmentPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<Equipment[]>([]);
  const [member, setMember] = useState<{ role: string } | null>(null);
  const [showForm, setShowForm] = useState(searchParams.get("add") === "1");
  const [form, setForm] = useState({ name: "", category: "", condition: "good", purchase_date: "", service_due_date: "", notes: "" });
  const [editId, setEditId] = useState<number | null>(null);

  const getToken = () => localStorage.getItem("token");

  useEffect(() => {
    const m = localStorage.getItem("member");
    if (m) setMember(JSON.parse(m));
    loadItems();
  }, []);

  const loadItems = async () => {
    const token = getToken();
    if (!token) return;
    const res = await fetch("/api/equipment", { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setItems(await res.json());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (editId) {
      await fetch(`/api/equipment/${editId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ condition: form.condition, service_due_date: form.service_due_date, notes: form.notes }),
      });
    } else {
      await fetch("/api/equipment", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
    }
    setShowForm(false);
    setEditId(null);
    setForm({ name: "", category: "", condition: "good", purchase_date: "", service_due_date: "", notes: "" });
    loadItems();
  };

  const handleDelete = async (id: number) => {
    const token = getToken();
    await fetch(`/api/equipment/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    loadItems();
  };

  const daysUntilService = (date: string) => {
    const due = new Date(date);
    const now = new Date();
    return Math.ceil((due.getTime() - now.getTime()) / 86400000);
  };

  const overdueItems = items.filter((i) => i.service_due_date && daysUntilService(i.service_due_date) < 0);
  const dueSoonItems = items.filter((i) => i.service_due_date && daysUntilService(i.service_due_date) >= 0 && daysUntilService(i.service_due_date) <= 30);

  return (
    <AppShell>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Equipment</h1>
          {member?.role === "admin" && (
            <button
              onClick={() => { setShowForm(!showForm); setEditId(null); }}
              className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover"
            >
              + Add Equipment
            </button>
          )}
        </div>

        {(overdueItems.length > 0 || dueSoonItems.length > 0) && (
          <div className="flex gap-3 mb-4">
            {overdueItems.length > 0 && (
              <div className="bg-red-50 text-red-700 px-4 py-2 rounded-lg text-sm font-medium">
                ⚠ {overdueItems.length} item{overdueItems.length > 1 ? "s" : ""} overdue for service
              </div>
            )}
            {dueSoonItems.length > 0 && (
              <div className="bg-yellow-50 text-yellow-700 px-4 py-2 rounded-lg text-sm font-medium">
                🔧 {dueSoonItems.length} item{dueSoonItems.length > 1 ? "s" : ""} due for service within 30 days
              </div>
            )}
          </div>
        )}

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-white rounded-xl border p-4 mb-6 grid grid-cols-3 gap-3">
            <input type="text" placeholder="Equipment name" required value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input type="text" placeholder="Category" value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <select value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm">
              <option value="new">New</option>
              <option value="good">Good</option>
              <option value="fair">Fair</option>
              <option value="worn">Worn</option>
              <option value="broken">Broken</option>
            </select>
            <input type="date" placeholder="Purchase date" value={form.purchase_date}
              onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input type="date" placeholder="Service due date" value={form.service_due_date}
              onChange={(e) => setForm({ ...form, service_due_date: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input type="text" placeholder="Notes" value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <button type="submit" className="col-span-3 py-2 bg-green-600 text-white rounded-lg text-sm font-medium">
              {editId ? "Update" : "Add"} Equipment
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {items.map((item) => {
            const dueDays = item.service_due_date ? daysUntilService(item.service_due_date) : null;
            const isOverdue = dueDays !== null && dueDays < 0;
            const isDueSoon = dueDays !== null && dueDays >= 0 && dueDays <= 30;

            return (
              <div key={item.id} className="bg-white rounded-xl border p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold">{item.name}</h3>
                    {item.category && (
                      <span className="text-xs text-zinc-400">{item.category}</span>
                    )}
                  </div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${conditionColors[item.condition] || conditionColors.good}`}>
                    {item.condition}
                  </span>
                </div>

                <div className="text-xs text-zinc-500 space-y-1 mt-3">
                  {item.purchase_date && <p>Purchased: {item.purchase_date}</p>}
                  {item.last_service_date && <p>Last service: {item.last_service_date}</p>}
                  {item.service_due_date && (
                    <p className={isOverdue ? "text-red-600 font-medium" : isDueSoon ? "text-yellow-600 font-medium" : ""}>
                      Service due: {item.service_due_date}
                      {isOverdue && ` (${Math.abs(dueDays!)} days overdue)`}
                      {isDueSoon && ` (in ${dueDays} days)`}
                    </p>
                  )}
                  {item.notes && <p className="mt-2 text-zinc-400">{item.notes}</p>}
                </div>

                {member?.role === "admin" && (
                  <div className="flex gap-2 mt-3 pt-3 border-t">
                    <button
                      onClick={() => {
                        setEditId(item.id);
                        setForm({
                          name: item.name,
                          category: item.category || "",
                          condition: item.condition,
                          purchase_date: item.purchase_date || "",
                          service_due_date: item.service_due_date || "",
                          notes: item.notes || "",
                        });
                        setShowForm(true);
                      }}
                      className="text-xs text-primary hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="text-xs text-red-500 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {items.length === 0 && (
            <div className="col-span-3 text-center text-zinc-400 py-12">No equipment registered</div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
