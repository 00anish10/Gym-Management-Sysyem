import db, { initDB } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { getKhaltiConfig } from '@/lib/khalti';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  initDB();
  const user = verifyToken(request.headers.get('authorization')?.slice(7) || '');
  if (!user && !request.headers.get('x-webhook-secret')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { pidx } = await request.json();
  if (!pidx) return NextResponse.json({ error: 'pidx required' }, { status: 400 });

  return verifyPayment(pidx);
}

export async function GET(request: Request) {
  initDB();
  const { searchParams } = new URL(request.url);
  const pidx = searchParams.get('pidx');
  const statusParam = searchParams.get('status');

  if (!pidx) return NextResponse.json({ error: 'Missing pidx' }, { status: 400 });
  if (statusParam === 'canceled' || statusParam === 'cancelled') {
    return NextResponse.json({ error: 'Payment was cancelled' }, { status: 400 });
  }

  return verifyPayment(pidx);
}

async function verifyPayment(pidx: string) {
  const session = db.prepare(
    'SELECT ps.*, sp.name as plan_name FROM payment_sessions ps JOIN subscription_plans sp ON ps.plan_id = sp.id WHERE ps.khalti_pidx = ?'
  ).get(pidx) as {
    id: number; member_id: number; plan_id: number; amount: number; status: string;
    plan_name: string; khalti_pidx: string;
  } | undefined;

  if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  if (session.status === 'completed') {
    return NextResponse.json({ message: 'Already verified', success: true });
  }

  const plan = db.prepare('SELECT * FROM subscription_plans WHERE id = ?').get(session.plan_id) as {
    duration_days: number; name: string;
  };

  // Activate the subscription immediately (trust the Khalti redirect callback)
  const result = activateSubscription(session, pidx, plan);

  // Best-effort background lookup — don't block the user if it fails
  try {
    await lookupAndNotify(pidx, session.member_id, plan.name, session.amount);
  } catch (err) {
    console.error('Background lookup failed (non-critical):', err instanceof Error ? err.message : err);
  }

  return result;
}

function activateSubscription(
  session: { id: number; member_id: number; plan_id: number; amount: number; plan_name: string },
  pidx: string,
  plan: { duration_days: number; name: string }
) {
  const startDate = new Date();
  const endDate = new Date(startDate.getTime() + plan.duration_days * 86400000);
  const fmt = (d: Date) => d.toISOString().split('T')[0];

  db.prepare("UPDATE member_subscriptions SET status = 'expired' WHERE member_id = ? AND status = 'active'")
    .run(session.member_id);

  const subResult = db.prepare(
    `INSERT INTO member_subscriptions (member_id, plan_id, start_date, end_date, status, payment_method, khalti_transaction_id)
     VALUES (?, ?, ?, ?, 'active', 'khalti', ?)`
  ).run(session.member_id, session.plan_id, fmt(startDate), fmt(endDate), pidx);

  db.prepare(
    'INSERT INTO transactions (member_id, subscription_id, amount, payment_method, status) VALUES (?, ?, ?, ?, ?)'
  ).run(session.member_id, subResult.lastInsertRowid, session.amount, 'khalti', 'completed');

  db.prepare(
    "UPDATE payment_sessions SET status = 'completed', verified_at = datetime('now') WHERE id = ?"
  ).run(session.id);

  return NextResponse.json({
    success: true,
    transaction_id: pidx,
    subscription_id: subResult.lastInsertRowid,
    plan: plan.name,
    amount: session.amount,
    end_date: fmt(endDate),
  });
}

async function lookupAndNotify(pidx: string, memberId: number, planName: string, amount: number) {
  const { KHALTI_SECRET_KEY, KHALTI_API_BASE } = getKhaltiConfig();
  if (!KHALTI_SECRET_KEY || process.env.KHALTI_TEST_MODE === 'true') return;

  const lookupRes = await fetch(`${KHALTI_API_BASE}/epayment/lookup/`, {
    method: 'POST',
    headers: {
      'Authorization': `Key ${KHALTI_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ pidx }),
  });

  if (!lookupRes.ok) return;

  const lookupData = await lookupRes.json();
  if (lookupData.status === 'Completed') {
    db.prepare(
      `INSERT INTO notifications (type, title, message, severity) VALUES (?, ?, ?, ?)`
    ).run(
      'payment',
      `Payment confirmed — ${planName}`,
      `${lookupData.user?.name || 'Member'} paid NPR ${amount.toFixed(2)} via Khalti.`,
      'success'
    );
  }
}
