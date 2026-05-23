"use server";

import db from "@/lib/db";

export async function seedDB() {
  const { initDB } = await import("@/lib/db");
  initDB();

  const count = (
    db.prepare("SELECT COUNT(*) as count FROM subscription_plans").get() as {
      count: number;
    }
  ).count;

  if (count === 0) {
    db.prepare(
      "INSERT INTO subscription_plans (name, duration_days, price, description) VALUES (?, ?, ?, ?)"
    ).run("Monthly", 30, 49.99, "Full gym access for one month");
    db.prepare(
      "INSERT INTO subscription_plans (name, duration_days, price, description) VALUES (?, ?, ?, ?)"
    ).run("Quarterly", 90, 129.99, "Full gym access for three months");
    db.prepare(
      "INSERT INTO subscription_plans (name, duration_days, price, description) VALUES (?, ?, ?, ?)"
    ).run("Yearly", 365, 399.99, "Full gym access for one year");
    db.prepare(
      "INSERT INTO subscription_plans (name, duration_days, price, description) VALUES (?, ?, ?, ?)"
    ).run("Day Pass", 1, 9.99, "One day gym access");
  }

  const adminCount = (
    db.prepare("SELECT COUNT(*) as count FROM members WHERE role = ?").get(
      "admin"
    ) as { count: number }
  ).count;

  if (adminCount === 0) {
    const { hashPassword } = await import("@/lib/auth");
    db.prepare(
      "INSERT INTO members (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)"
    ).run("Admin", "admin@gym.com", "555-0000", hashPassword("admin123"), "admin");
  }
}
