import db, { initDB } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { NextResponse } from 'next/server';

function getUser(req: Request) {
  const auth = req.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7));
}

export async function GET(req: Request) {
  initDB();
  const user = getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const searchParams = new URL(req.url).searchParams;
  const memberId = searchParams.get('member_id');

  let txns;
  if (memberId) {
    txns = db.prepare(`
      SELECT t.*, sp.name as plan_name
      FROM transactions t
      LEFT JOIN member_subscriptions ms ON t.subscription_id = ms.id
      LEFT JOIN subscription_plans sp ON ms.plan_id = sp.id
      WHERE t.member_id = ?
      ORDER BY t.created_at DESC
    `).all(memberId);
  } else {
    txns = db.prepare(`
      SELECT t.*, m.name as member_name, sp.name as plan_name
      FROM transactions t
      JOIN members m ON t.member_id = m.id
      LEFT JOIN member_subscriptions ms ON t.subscription_id = ms.id
      LEFT JOIN subscription_plans sp ON ms.plan_id = sp.id
      ORDER BY t.created_at DESC LIMIT 50
    `).all();
  }

  return NextResponse.json(txns);
}

export async function POST(req: Request) {
  initDB();
  const user = getUser(req);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { member_id, subscription_id, amount, payment_method } = await req.json();
  if (!member_id || !amount) return NextResponse.json({ error: 'member_id and amount required' }, { status: 400 });

  const result = db.prepare(
    'INSERT INTO transactions (member_id, subscription_id, amount, payment_method) VALUES (?, ?, ?, ?)'
  ).run(member_id, subscription_id || null, amount, payment_method || 'cash');

  const txn = db.prepare('SELECT * FROM transactions WHERE id = ?').get(result.lastInsertRowid);
  return NextResponse.json(txn, { status: 201 });
}
