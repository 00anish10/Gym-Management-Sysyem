"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";

type CheckInRecord = {
  id: number; member_name: string; check_in_time: string;
  check_out_time: string | null; duration_minutes: number | null;
};

export default function CheckinPage() {
  const router = useRouter();
  const [member, setMember] = useState<{ id: number; name: string; role: string } | null>(null);
  const [search, setSearch] = useState("");
  const [members, setMembers] = useState<{ id: number; name: string; email: string }[]>([]);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [records, setRecords] = useState<CheckInRecord[]>([]);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);

  const getToken = () => localStorage.getItem("token");

  useEffect(() => {
    const m = localStorage.getItem("member");
    if (m) setMember(JSON.parse(m));
    loadRecords();
  }, [date]);

  const loadRecords = async () => {
    const token = getToken();
    if (!token) return;
    const res = await fetch(`/api/attendance?date=${date}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setRecords(await res.json());
  };

  const searchMembers = async (q: string) => {
    setSearch(q);
    if (q.length < 2) { setMembers([]); return; }
    const token = getToken();
    const res = await fetch(`/api/members?search=${q}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setMembers(await res.json());
  };

  const doCheckin = async (memberId: number, memberName: string) => {
    const token = getToken();
    setMessage(""); setIsError(false);

    const res = await fetch("/api/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ member_id: memberId }),
    });

    const data = await res.json();
    if (res.ok) {
      setMessage(`✅ ${memberName} checked in!`);
      setSearch(""); setMembers([]);
      loadRecords();
    } else {
      setIsError(true);
      setMessage(`❌ ${data.error || "Check-in failed"}`);
    }
    setTimeout(() => { setMessage(""); setIsError(false); }, 3000);
  };

  const doCheckout = async (checkinId: number) => {
    const token = getToken();
    await fetch("/api/attendance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id: checkinId }),
    });
    loadRecords();
  };

  return (
    <AppShell>
      <div className="p-6 max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Attendance</h1>

        {message && (
          <div className={`mb-4 p-3 rounded-lg text-sm ${isError ? "bg-red-50 text-red-600" : "bg-green-50 text-green-600"}`}>
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-xl border p-5">
            <h2 className="font-semibold mb-4">Quick Check-In</h2>
            <div className="relative">
              <input
                type="text"
                placeholder="Search member..."
                value={search}
                onChange={(e) => searchMembers(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
              {members.length > 0 && (
                <div className="absolute top-full left-0 right-0 bg-white border rounded-lg mt-1 shadow-lg z-10">
                  {members.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => doCheckin(m.id, m.name)}
                      className="w-full text-left px-4 py-3 text-sm hover:bg-zinc-50 border-b last:border-0"
                    >
                      <span className="font-medium">{m.name}</span>
                      <span className="text-zinc-400 ml-2">{m.email}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border p-5">
            <h2 className="font-semibold mb-4">Filter by Date</h2>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 border rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border">
          <div className="p-4 border-b flex items-center justify-between">
            <h2 className="font-semibold">Daily Attendance Log — {date}</h2>
            <span className="text-sm text-zinc-500">{records.length} check-ins</span>
          </div>
          {records.length === 0 ? (
            <p className="text-sm text-zinc-400 p-6 text-center">No check-ins for this date</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 border-b">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Member</th>
                  <th className="text-left px-4 py-3 font-medium">Check-In</th>
                  <th className="text-left px-4 py-3 font-medium">Check-Out</th>
                  <th className="text-left px-4 py-3 font-medium">Duration</th>
                  <th className="text-right px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} className="border-b hover:bg-zinc-50">
                    <td className="px-4 py-3 font-medium">{r.member_name}</td>
                    <td className="px-4 py-3 text-zinc-500">
                      {new Date(r.check_in_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </td>
                    <td className="px-4 py-3 text-zinc-500">
                      {r.check_out_time
                        ? new Date(r.check_out_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {r.duration_minutes
                        ? `${r.duration_minutes} min`
                        : <span className="text-green-600 text-xs font-medium">In gym</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!r.check_out_time && (
                        <button
                          onClick={() => doCheckout(r.id)}
                          className="px-3 py-1 text-xs bg-amber-500 text-white rounded-lg hover:bg-amber-600"
                        >
                          Check-Out
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AppShell>
  );
}
