"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";

type Trainer = {
  id: number; name: string; email: string | null; phone: string | null;
  specialty: string | null; rating: number; bio: string | null;
  member_count: number; photo_url: string | null;
};

type Member_ = { id: number; name: string; email: string };

export default function TrainersPage() {
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [member, setMember] = useState<{ role: string } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", specialty: "", bio: "" });
  const [selectedTrainer, setSelectedTrainer] = useState<Trainer | null>(null);
  const [availableMembers, setAvailableMembers] = useState<Member_[]>([]);
  const [assignedMembers, setAssignedMembers] = useState<Member_[]>([]);

  const getToken = () => localStorage.getItem("token");

  useEffect(() => {
    const m = localStorage.getItem("member");
    if (m) setMember(JSON.parse(m));
    loadTrainers();
  }, []);

  const loadTrainers = async () => {
    const token = getToken();
    if (!token) return;
    const res = await fetch("/api/trainers", { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setTrainers(await res.json());
  };

  const loadTrainerDetail = async (id: number) => {
    const token = getToken();
    const [detailRes, membersRes] = await Promise.all([
      fetch(`/api/trainers/${id}`, { headers: { Authorization: `Bearer ${token}` } }),
      fetch("/api/members", { headers: { Authorization: `Bearer ${token}` } }),
    ]);
    if (detailRes.ok) {
      const data = await detailRes.json();
      setSelectedTrainer(data);
      setAssignedMembers(data.members || []);
    }
    if (membersRes.ok) {
      const allMembers = await membersRes.json();
      setAvailableMembers(allMembers);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    const res = await fetch("/api/trainers", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowForm(false);
      setForm({ name: "", email: "", phone: "", specialty: "", bio: "" });
      loadTrainers();
    }
  };

  const assignMember = async (trainerId: number, memberId: number) => {
    const token = getToken();
    await fetch(`/api/trainers/${trainerId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ member_id: memberId, action: "assign" }),
    });
    loadTrainerDetail(trainerId);
    loadTrainers();
  };

  const removeMember = async (trainerId: number, memberId: number) => {
    const token = getToken();
    await fetch(`/api/trainers/${trainerId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ member_id: memberId, action: "remove" }),
    });
    loadTrainerDetail(trainerId);
    loadTrainers();
  };

  return (
    <AppShell>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Trainers</h1>
          {member?.role === "admin" && (
            <button
              onClick={() => setShowForm(!showForm)}
              className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover"
            >
              + Add Trainer
            </button>
          )}
        </div>

        {showForm && (
          <form onSubmit={handleAdd} className="bg-white rounded-xl border p-4 mb-6 grid grid-cols-2 gap-3">
            <input type="text" placeholder="Name" required value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input type="email" placeholder="Email" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input type="tel" placeholder="Phone" value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <input type="text" placeholder="Specialty" value={form.specialty}
              onChange={(e) => setForm({ ...form, specialty: e.target.value })}
              className="px-3 py-2 border rounded-lg text-sm" />
            <textarea placeholder="Bio" value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="col-span-2 px-3 py-2 border rounded-lg text-sm" />
            <button type="submit" className="col-span-2 py-2 bg-green-600 text-white rounded-lg text-sm">Add Trainer</button>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
          {trainers.map((t) => (
            <div key={t.id} className="bg-white rounded-xl border p-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold shrink-0">
                  {t.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold truncate">{t.name}</h3>
                  {t.specialty && <p className="text-xs text-zinc-400">{t.specialty}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-yellow-500 text-sm">★</span>
                  <span className="text-sm font-medium">{t.rating.toFixed(1)}</span>
                </div>
              </div>

              {t.bio && <p className="text-xs text-zinc-500 mt-2 line-clamp-2">{t.bio}</p>}

              <div className="flex items-center justify-between mt-3 pt-3 border-t text-xs text-zinc-400">
                <span>{t.member_count} member{t.member_count !== 1 ? "s" : ""}</span>
                <button
                  onClick={() => loadTrainerDetail(t.id)}
                  className="text-primary hover:underline font-medium"
                >
                  Manage
                </button>
              </div>
            </div>
          ))}
          {trainers.length === 0 && (
            <div className="col-span-3 text-center text-zinc-400 py-12">No trainers registered</div>
          )}
        </div>

        {selectedTrainer && (
          <div className="bg-white rounded-xl border p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg">{selectedTrainer.name} — Assigned Members</h2>
              <button
                onClick={() => setSelectedTrainer(null)}
                className="text-sm text-zinc-400 hover:text-zinc-600"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-medium mb-2">Current Members ({assignedMembers.length})</h3>
                {assignedMembers.length === 0 ? (
                  <p className="text-sm text-zinc-400">No members assigned</p>
                ) : (
                  <ul className="space-y-1">
                    {assignedMembers.map((m) => (
                      <li key={m.id} className="text-sm flex justify-between items-center py-1.5 px-3 bg-zinc-50 rounded-lg">
                        <span>{m.name}</span>
                        {member?.role === "admin" && (
                          <button
                            onClick={() => removeMember(selectedTrainer.id, m.id)}
                            className="text-xs text-red-500 hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="text-sm font-medium mb-2">Assign Members</h3>
                {availableMembers.length === 0 ? (
                  <p className="text-sm text-zinc-400">No members available</p>
                ) : (
                  <select
                    onChange={(e) => {
                      if (e.target.value) {
                        assignMember(selectedTrainer.id, Number(e.target.value));
                        e.target.value = "";
                      }
                    }}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                    defaultValue=""
                  >
                    <option value="" disabled>Select a member...</option>
                    {availableMembers
                      .filter((am) => !assignedMembers.find((asm) => asm.id === am.id))
                      .map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                  </select>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
