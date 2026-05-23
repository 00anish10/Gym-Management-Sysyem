import db, { initDB } from '@/lib/db';
import { getKhaltiConfig } from '@/lib/khalti';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  initDB();

  const body = await request.json();
  const { pidx, transaction_id, status, amount } = body;

  if (!pidx) return NextResponse.json({ error: 'pidx required' }, { status: 400 });

  const session = db.prepare(
    'SELECT * FROM payment_sessions WHERE khalti_pidx = ?'
  ).get(pidx) as {
    id: number; member_id: number; plan_id: number; amount: number; status: string;
    khalti_pidx: string;
  } | undefined;

  if (!session) {
    console.warn(`Webhook: no session for pidx=${pidx}`);
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }

  if (session.status === 'completed') {
    return NextResponse.json({ message: 'Already processed' });
  }

  if (status === 'Completed') {
    const plan = db.prepare('SELECT * FROM subscription_plans WHERE id = ?').get(session.plan_id) as {
      duration_days: number; name: string;
    };

    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + plan.duration_days * 86400000);
    const fmt = (d: Date) => d.toISOString().split('T')[0];

    db.prepare("UPDATE member_subscriptions SET status = 'expired' WHERE member_id = ? AND status = 'active'")
      .run(session.member_id);

    const subResult = db.prepare(
      `INSERT INTO member_subscriptions (member_id, plan_id, start_date, end_date, status, payment_method, khalti_transaction_id)
       VALUES (?, ?, ?, ?, 'active', 'khalti', ?)`
    ).run(session.member_id, session.plan_id, fmt(startDate), fmt(endDate), transaction_id || pidx);

    db.prepare(
      'INSERT INTO transactions (member_id, subscription_id, amount, payment_method, status) VALUES (?, ?, ?, ?, ?)'
    ).run(session.member_id, subResult.lastInsertRowid, session.amount, 'khalti', 'completed');

    db.prepare(
      "UPDATE payment_sessions SET status = 'completed', verified_at = datetime('now') WHERE id = ?"
    ).run(session.id);

    db.prepare(
      `INSERT INTO notifications (type, title, message, severity) VALUES (?, ?, ?, ?)`
    ).run(
      'payment',
      `Auto-renewal — ${plan.name}`,
      `Subscription auto-renewed for $${session.amount.toFixed(2)} via Khalti. Active until ${fmt(endDate)}.`,
      'success'
    );

    return NextResponse.json({ success: true, subscription_id: subResult.lastInsertRowid });
  }

  db.prepare("UPDATE payment_sessions SET status = ? WHERE id = ?").run(
    status === 'User cancelled' ? 'cancelled' : 'failed', session.id
  );

  return NextResponse.json({ success: true, status: 'updated' });
}
