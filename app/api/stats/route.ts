import db, { initDB } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { NextResponse } from 'next/server';

function getUser(request: Request) {
  const auth = request.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7));
}

export async function GET(request: Request) {
  initDB();
  const user = getUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const totalMembers = (db.prepare('SELECT COUNT(*) as count FROM members').get() as { count: number }).count;

  const activeSubs = (db.prepare(
    "SELECT COUNT(*) as count FROM member_subscriptions WHERE status = 'active' AND end_date >= date('now')"
  ).get() as { count: number }).count;

  const todayCheckins = (db.prepare(
    "SELECT COUNT(*) as count FROM check_ins WHERE date(check_in_time) = date('now')"
  ).get() as { count: number }).count;

  const totalRevenue = (db.prepare(
    "SELECT COALESCE(SUM(sp.price), 0) as total FROM member_subscriptions ms JOIN subscription_plans sp ON ms.plan_id = sp.id WHERE ms.status = 'active'"
  ).get() as { total: number }).total;

  const todayNewMembers = (db.prepare(
    "SELECT COUNT(*) as count FROM members WHERE date(created_at) = date('now')"
  ).get() as { count: number }).count;

  const pendingCheckouts = (db.prepare(
    "SELECT COUNT(*) as count FROM check_ins WHERE date(check_in_time) = date('now') AND check_out_time IS NULL"
  ).get() as { count: number }).count;

  const planDistribution = db.prepare(`
    SELECT sp.name, COUNT(ms.id) as count
    FROM subscription_plans sp
    LEFT JOIN member_subscriptions ms ON sp.id = ms.plan_id AND ms.status = 'active' AND ms.end_date >= date('now')
    GROUP BY sp.id
    ORDER BY count DESC
  `).all();

  const recentCheckins = db.prepare(
    `SELECT c.*, m.name as member_name FROM check_ins c JOIN members m ON c.member_id = m.id ORDER BY c.check_in_time DESC LIMIT 10`
  ).all();

  const expiringSubs = db.prepare(
    `SELECT ms.*, m.name as member_name, sp.name as plan_name
     FROM member_subscriptions ms
     JOIN members m ON ms.member_id = m.id
     JOIN subscription_plans sp ON ms.plan_id = sp.id
     WHERE ms.status = 'active' AND ms.end_date BETWEEN date('now') AND date('now', '+7 days')
     ORDER BY ms.end_date ASC`
  ).all();

  return NextResponse.json({
    totalMembers,
    activeSubscriptions: activeSubs,
    todayCheckins,
    totalRevenue,
    todayNewMembers,
    pendingCheckouts,
    planDistribution,
    recentCheckins,
    expiringSubscriptions: expiringSubs,
  });
}
