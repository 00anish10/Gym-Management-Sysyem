"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: "📊", admin: false },
  { href: "/members", label: "Members", icon: "👥", admin: false },
  { href: "/attendance", label: "Attendance", icon: "📋", admin: false },
  { href: "/subscriptions", label: "Plans & Billing", icon: "💳", admin: false },
  { href: "/payments/admin", label: "Payments", icon: "💸", admin: true },
  { href: "/equipment", label: "Equipment", icon: "🏋️", admin: false },
  { href: "/trainers", label: "Trainers", icon: "🎓", admin: false },
  { href: "/notifications", label: "Notifications", icon: "🔔", admin: false },
  { href: "/settings", label: "Settings", icon: "⚙️", admin: false },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [member, setMember] = useState<{ name: string; role: string } | null>(null);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const m = localStorage.getItem("member");
    if (m) setMember(JSON.parse(m));
    const token = localStorage.getItem("token");

    fetch("/api/notifications", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        const unreadCount = (data as { is_read: number }[]).filter((n) => !n.is_read).length;
        setUnread(unreadCount);
      })
      .catch(() => {});
  }, []);

  const logout = () => {
    localStorage.clear();
    router.push("/");
  };

  return (
    <div className="flex h-screen bg-zinc-50">
      <aside className="w-64 bg-white border-r flex flex-col shrink-0">
        <div className="p-4 border-b">
          <Link href="/dashboard" className="text-xl font-bold text-primary">
            💪 Gym Manager
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems
            .filter((item) => !item.admin || member?.role === "admin")
            .map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
                {item.href === "/notifications" && unread > 0 && (
                  <span className="ml-auto bg-danger text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                    {unread}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t">
          {member && (
            <div className="flex items-center justify-between">
              <div className="text-sm">
                <p className="font-medium truncate">{member.name}</p>
                <p className="text-zinc-400 text-xs">{member.role}</p>
              </div>
              <button
                onClick={logout}
                className="text-xs text-danger hover:underline"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
