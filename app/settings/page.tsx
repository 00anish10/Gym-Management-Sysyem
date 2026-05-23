"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";

type Settings = {
  notifications_enabled: number;
  two_factor_enabled: number;
  biometrics_enabled: number;
  cctv_enabled: number;
  data_backup_enabled: number;
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);

  const getToken = () => localStorage.getItem("token");

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const token = getToken();
    if (!token) return;
    const res = await fetch("/api/settings", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setSettings(await res.json());
  };

  const toggle = async (key: keyof Settings) => {
    if (!settings) return;
    const token = getToken();
    setSaving(true);
    const newVal = settings[key] ? 0 : 1;
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ [key]: newVal }),
    });
    if (res.ok) {
      setSettings({ ...settings, [key]: newVal });
    }
    setSaving(false);
  };

  const sections = [
    {
      title: "Notifications",
      description: "Manage your notification preferences",
      items: [
        {
          key: "notifications_enabled" as keyof Settings,
          label: "Push Notifications",
          desc: "Receive alerts for expiries, check-ins, and updates",
          icon: "🔔",
        },
      ],
    },
    {
      title: "Security",
      description: "Enhanced security features for your account",
      items: [
        {
          key: "two_factor_enabled" as keyof Settings,
          label: "Two-Factor Authentication",
          desc: "Add an extra layer of security with 2FA",
          icon: "🔐",
        },
        {
          key: "biometrics_enabled" as keyof Settings,
          label: "Biometric Login",
          desc: "Use fingerprint or face ID to sign in faster",
          icon: "👆",
        },
        {
          key: "cctv_enabled" as keyof Settings,
          label: "CCTV Monitoring Access",
          desc: "View live camera feeds from the gym floor",
          icon: "📹",
        },
      ],
    },
    {
      title: "Data",
      description: "Manage your data and backups",
      items: [
        {
          key: "data_backup_enabled" as keyof Settings,
          label: "Automatic Data Backup",
          desc: "Regularly backup member data and attendance logs",
          icon: "💾",
        },
      ],
    },
  ];

  return (
    <AppShell>
      <div className="p-6 max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Settings</h1>

        {saving && (
          <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-lg text-sm mb-4">
            Saving...
          </div>
        )}

        <div className="space-y-6">
          {sections.map((section) => (
            <div key={section.title} className="bg-white rounded-xl border overflow-hidden">
              <div className="p-5 pb-3">
                <h2 className="font-semibold text-lg">{section.title}</h2>
                <p className="text-sm text-zinc-500">{section.description}</p>
              </div>
              <div className="divide-y">
                {section.items.map((item) => (
                  <div key={item.key} className="px-5 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{item.icon}</span>
                      <div>
                        <p className="text-sm font-medium">{item.label}</p>
                        <p className="text-xs text-zinc-400">{item.desc}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => toggle(item.key)}
                      className={`relative w-12 h-6 rounded-full transition-colors ${
                        settings?.[item.key] ? "bg-primary" : "bg-zinc-300"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                          settings?.[item.key] ? "translate-x-6" : ""
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 bg-white rounded-xl border p-5">
          <h2 className="font-semibold mb-2">Account</h2>
          <p className="text-sm text-zinc-500 mb-3">
            Manage your account information and preferences.
          </p>
          <button
            onClick={() => {
              localStorage.clear();
              window.location.href = "/";
            }}
            className="px-4 py-2 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
          >
            Sign Out of All Devices
          </button>
        </div>
      </div>
    </AppShell>
  );
}
