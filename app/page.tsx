"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { seedDB } from "@/lib/seed-action";

export default function Home() {
  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    if (!seeded) {
      seedDB().then(() => setSeeded(true));
    }
  }, [seeded]);

  return (
    <div className="flex flex-col flex-1">
      <header className="border-b bg-white">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-primary">💪 Gym Manager</h1>
          <div className="flex gap-3">
            <Link
              href="/login"
              className="px-4 py-2 text-sm font-medium text-zinc-700 hover:text-zinc-900"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 text-sm font-medium bg-primary text-white rounded-lg hover:bg-primary-hover"
            >
              Register
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-16">
        <div className="max-w-2xl text-center">
          <h2 className="text-4xl font-bold tracking-tight mb-4">
            Manage Your Gym, Effortlessly
          </h2>
          <p className="text-lg text-zinc-600 mb-8">
            Track members, manage subscriptions, and log daily check-ins — all
            in one place.
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              href="/register"
              className="px-6 py-3 bg-primary text-white font-medium rounded-lg hover:bg-primary-hover"
            >
              Get Started
            </Link>
            <Link
              href="/login"
              className="px-6 py-3 border border-zinc-300 font-medium rounded-lg hover:bg-zinc-50"
            >
              Sign In
            </Link>
          </div>
          <div className="mt-12 grid grid-cols-3 gap-6 text-left">
            <div className="p-4 rounded-xl bg-white border">
              <h3 className="font-semibold mb-2">📋 Member Management</h3>
              <p className="text-sm text-zinc-500">
                Register and manage all gym members in one dashboard.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white border">
              <h3 className="font-semibold mb-2">📦 Subscription Plans</h3>
              <p className="text-sm text-zinc-500">
                Create plans, assign subscriptions, track renewals.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white border">
              <h3 className="font-semibold mb-2">✅ Check-In System</h3>
              <p className="text-sm text-zinc-500">
                Daily check-ins with active subscription validation.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
