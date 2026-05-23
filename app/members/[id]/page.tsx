"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";

type Subscription = {
  id: number; plan_name: string; plan_id: number; start_date: string;
  end_date: string; status: string;
};
type CheckIn = { id: number; check_in_time: string; check_out_time: string | null };
type Workout = { id: number; exercise: string; sets: number; reps: number; weight: number; date: string };
type MemberDetail = {
  id: number; name: string; email: string; phone: string | null;
  role: string; created_at: string; weight: number | null; height: number | null;
  body_fat: number | null; goal: string | null;
  subscriptions: Subscription[];
  checkins: CheckIn[];
  workouts: Workout[];
};
type Plan = { id: number; name: string; duration_days: number; price: number; description: string };

export default function MemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [detail, setDetail] = useState<MemberDetail | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [member, setMember] = useState<{ role: string } | null>(null);
  const [workoutForm, setWorkoutForm] = useState({ exercise: "", sets: "", reps: "", weight: "" });
  const [bodyForm, setBodyForm] = useState({ weight: "", height: "", body_fat: "", goal: "" });
  const [showBodyForm, setShowBodyForm] = useState(false);

  const getToken = () => localStorage.getItem("token");

  useEffect(() => {
    const m = localStorage.getItem("member");
    if (m) setMember(JSON.parse(m));
    loadData();
  }, []);

  const loadData = async () => {
    const token = getToken();
    if (!token) { router.push("/login"); return; }
    const [detailRes, plansRes] = await Promise.all([
      fetch(`/api/members/${id}`, { headers: { Authorization: `Bearer ${token}` } }),
      fetch("/api/subscription-plans", { headers: { Authorization: `Bearer ${token}` } }),
    ]);
    if (detailRes.ok) setDetail(await detailRes.json());
    if (plansRes.ok) setPlans(await plansRes.json());
  };

  const assignPlan = async (planId: number) => {
    const token = getToken();
    const res = await fetch("/api/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ member_id: Number(id), plan_id: planId }),
    });
    if (res.ok) loadData();
  };

  const addWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    await fetch("/api/workouts", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        member_id: Number(id),
        exercise: workoutForm.exercise,
        sets: Number(workoutForm.sets),
        reps: Number(workoutForm.reps),
        weight: Number(workoutForm.weight),
      }),
    });
    setWorkoutForm({ exercise: "", sets: "", reps: "", weight: "" });
    loadData();
  };

  const updateBody = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    await fetch(`/api/members/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(bodyForm),
    });
    setShowBodyForm(false);
    loadData();
  };

  if (!detail) return null;

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const today = new Date();
  const weekCheckins = detail.checkins.filter((c) => {
    const d = new Date(c.check_in_time);
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 6);
    return d >= weekAgo;
  });

  const checkedDays = new Set(weekCheckins.map((c) => new Date(c.check_in_time).toDateString()));

  return (
    <AppShell>
      <div className="p-6 max-w-7xl mx-auto">
        <button onClick={() => router.push("/members")} className="text-sm text-primary hover:underline mb-4 inline-block">
          ← Back to Members
        </button>

        <div className="bg-white rounded-xl border p-6 mb-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold">{detail.name}</h2>
              <p className="text-zinc-500 text-sm">{detail.email} {detail.phone && `· ${detail.phone}`}</p>
              <p className="text-xs text-zinc-400 mt-1">Member since {detail.created_at?.split('T')[0]} · Role: {detail.role}</p>
            </div>
            {member?.role === "admin" && (
              <button
                onClick={() => setShowBodyForm(!showBodyForm)}
                className="px-3 py-1.5 text-sm border rounded-lg hover:bg-zinc-50"
              >
                Edit Body Stats
              </button>
            )}
          </div>

          {showBodyForm && (
            <form onSubmit={updateBody} className="mt-4 grid grid-cols-4 gap-3 p-4 bg-zinc-50 rounded-lg">
              <input type="number" step="0.1" placeholder="Weight (kg)" value={bodyForm.weight}
                onChange={(e) => setBodyForm({ ...bodyForm, weight: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <input type="number" step="0.1" placeholder="Height (cm)" value={bodyForm.height}
                onChange={(e) => setBodyForm({ ...bodyForm, height: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <input type="number" step="0.1" placeholder="Body Fat %" value={bodyForm.body_fat}
                onChange={(e) => setBodyForm({ ...bodyForm, body_fat: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <input type="text" placeholder="Goal (e.g. Build muscle)" value={bodyForm.goal}
                onChange={(e) => setBodyForm({ ...bodyForm, goal: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <button type="submit" className="col-span-4 py-2 bg-primary text-white rounded-lg text-sm">Save</button>
            </form>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-xl border p-4 text-center">
            <p className="text-xs text-zinc-400">Weight</p>
            <p className="text-xl font-bold">{detail.weight ? `${detail.weight} kg` : "—"}</p>
          </div>
          <div className="bg-white rounded-xl border p-4 text-center">
            <p className="text-xs text-zinc-400">Height</p>
            <p className="text-xl font-bold">{detail.height ? `${detail.height} cm` : "—"}</p>
          </div>
          <div className="bg-white rounded-xl border p-4 text-center">
            <p className="text-xs text-zinc-400">Body Fat</p>
            <p className="text-xl font-bold">{detail.body_fat ? `${detail.body_fat}%` : "—"}</p>
          </div>
          <div className="bg-white rounded-xl border p-4 text-center">
            <p className="text-xs text-zinc-400">Goal</p>
            <p className="text-sm font-medium truncate">{detail.goal || "Not set"}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-xl border p-5">
            <h3 className="font-semibold mb-4">Weekly Attendance</h3>
            <div className="flex gap-2 justify-center">
              {weekDays.map((day, i) => {
                const date = new Date(today);
                date.setDate(date.getDate() - (6 - i));
                const key = date.toDateString();
                const checked = checkedDays.has(key);
                return (
                  <div key={day} className="flex flex-col items-center gap-1">
                    <span className="text-xs text-zinc-400">{day}</span>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-medium ${
                      checked ? "bg-green-500 text-white" : "bg-zinc-100 text-zinc-400"
                    }`}>
                      {checked ? "✓" : "—"}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl border p-5">
            <h3 className="font-semibold mb-4">Body Stats</h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-zinc-500">Weight Progress</span>
                  <span>{detail.weight ? `${detail.weight} kg` : "N/A"}</span>
                </div>
                <div className="w-full bg-zinc-100 rounded-full h-2">
                  <div className="bg-blue-500 rounded-full h-2" style={{ width: `${Math.min((detail.weight || 70) / 150 * 100, 100)}%` }} />
                </div>
              </div>
              {detail.body_fat && (
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-zinc-500">Body Fat</span>
                    <span>{detail.body_fat}%</span>
                  </div>
                  <div className="w-full bg-zinc-100 rounded-full h-2">
                    <div className="bg-orange-500 rounded-full h-2" style={{ width: `${detail.body_fat}%` }} />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border p-5">
            <h3 className="font-semibold mb-4">Workout Progress</h3>
            {detail.workouts.length === 0 ? (
              <p className="text-sm text-zinc-400">No workouts logged</p>
            ) : (
              <div className="space-y-2">
                {(detail.workouts as Workout[]).slice(0, 5).map((w) => (
                  <div key={w.id} className="text-sm flex justify-between items-center py-1">
                    <div>
                      <span className="font-medium">{w.exercise}</span>
                      <span className="text-zinc-400 ml-2">{w.sets}×{w.reps}</span>
                    </div>
                    <span className="text-primary font-medium">{w.weight ? `${w.weight}kg` : ""}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border p-5">
            <h3 className="font-semibold mb-3">Subscription History</h3>
            {detail.subscriptions.length === 0 ? (
              <p className="text-sm text-zinc-400">No subscriptions yet</p>
            ) : (
              <ul className="space-y-2">
                {detail.subscriptions.map((s) => (
                  <li key={s.id} className="text-sm border rounded-lg p-3">
                    <div className="flex justify-between">
                      <span className="font-medium">{s.plan_name}</span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        s.status === 'active' ? 'bg-green-100 text-green-700' :
                        s.status === 'expired' ? 'bg-red-100 text-red-700' : 'bg-zinc-100 text-zinc-600'
                      }`}>{s.status}</span>
                    </div>
                    <p className="text-zinc-400 text-xs mt-1">{s.start_date} → {s.end_date}</p>
                  </li>
                ))}
              </ul>
            )}

            {member?.role === "admin" && (
              <div className="mt-4 pt-4 border-t">
                <h4 className="text-sm font-medium mb-2">Assign New Plan</h4>
                <div className="flex gap-2 flex-wrap">
                  {plans.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => assignPlan(p.id)}
                      className="px-3 py-1.5 text-xs border rounded-lg hover:bg-zinc-50"
                    >
                      {p.name} (${p.price})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border p-5">
            <h3 className="font-semibold mb-3">Log Workout</h3>
            <form onSubmit={addWorkout} className="grid grid-cols-4 gap-2 mb-4">
              <input type="text" placeholder="Exercise" required value={workoutForm.exercise}
                onChange={(e) => setWorkoutForm({ ...workoutForm, exercise: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <input type="number" placeholder="Sets" value={workoutForm.sets}
                onChange={(e) => setWorkoutForm({ ...workoutForm, sets: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <input type="number" placeholder="Reps" value={workoutForm.reps}
                onChange={(e) => setWorkoutForm({ ...workoutForm, reps: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <input type="number" step="0.5" placeholder="Weight" value={workoutForm.weight}
                onChange={(e) => setWorkoutForm({ ...workoutForm, weight: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm" />
              <button type="submit" className="col-span-4 py-2 bg-primary text-white rounded-lg text-sm">Log Workout</button>
            </form>

            <h3 className="font-semibold mb-3">Recent Check-Ins</h3>
            {detail.checkins.length === 0 ? (
              <p className="text-sm text-zinc-400">No check-ins yet</p>
            ) : (
              <ul className="space-y-1">
                {detail.checkins.slice(0, 10).map((c) => {
                  const duration = c.check_out_time
                    ? Math.round((new Date(c.check_out_time).getTime() - new Date(c.check_in_time).getTime()) / 60000)
                    : null;
                  return (
                    <li key={c.id} className="text-sm flex justify-between py-1 border-b last:border-0">
                      <span className="text-zinc-600">
                        {new Date(c.check_in_time).toLocaleDateString()} {new Date(c.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="text-zinc-400 text-xs">
                        {duration ? `${duration} min` : "In gym"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
