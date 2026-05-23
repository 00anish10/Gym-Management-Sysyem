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

  const searchParams = new URL(request.url).searchParams;
  const memberId = searchParams.get('member_id');

  let subscriptions;
  if (memberId) {
    subscriptions = db.prepare(
      `SELECT ms.*, sp.name as plan_name, m.name as member_name
       FROM member_subscriptions ms
       JOIN subscription_plans sp ON ms.plan_id = sp.id
       JOIN members m ON ms.member_id = m.id
       WHERE ms.member_id = ?
       ORDER BY ms.created_at DESC`
    ).all(memberId);
  } else {
    subscriptions = db.prepare(
      `SELECT ms.*, sp.name as plan_name, m.name as member_name
       FROM member_subscriptions ms
       JOIN subscription_plans sp ON ms.plan_id = sp.id
       JOIN members m ON ms.member_id = m.id
       ORDER BY ms.created_at DESC`
    ).all();
  }

  return NextResponse.json(subscriptions);
}

export async function POST(request: Request) {
  initDB();
  const user = getUser(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { member_id, plan_id } = await request.json();

  if (!member_id || !plan_id) {
    return NextResponse.json({ error: 'member_id and plan_id required' }, { status: 400 });
  }

  const plan = db.prepare('SELECT * FROM subscription_plans WHERE id = ? AND is_active = 1').get(plan_id) as {
    duration_days: number;
  } | undefined;
  if (!plan) return NextResponse.json({ error: 'Plan not found' }, { status: 404 });

  const member = db.prepare('SELECT id FROM members WHERE id = ?').get(member_id);
  if (!member) return NextResponse.json({ error: 'Member not found' }, { status: 404 });

  const startDate = new Date().toISOString().split('T')[0];
  const endDate = new Date(Date.now() + plan.duration_days * 86400000).toISOString().split('T')[0];

  db.prepare(
    `UPDATE member_subscriptions SET status = 'expired' WHERE member_id = ? AND status = 'active'`
  ).run(member_id);

  const result = db.prepare(
    'INSERT INTO member_subscriptions (member_id, plan_id, start_date, end_date, status) VALUES (?, ?, ?, ?, ?)'
  ).run(member_id, plan_id, startDate, endDate, 'active');

  const sub = db.prepare(
    `SELECT ms.*, sp.name as plan_name, m.name as member_name
     FROM member_subscriptions ms
     JOIN subscription_plans sp ON ms.plan_id = sp.id
     JOIN members m ON ms.member_id = m.id
     WHERE ms.id = ?`
  ).get(result.lastInsertRowid);

  return NextResponse.json(sub, { status: 201 });
}
