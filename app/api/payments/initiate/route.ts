import db, { initDB } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { getKhaltiConfig } from '@/lib/khalti';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  initDB();
  const user = verifyToken(request.headers.get('authorization')?.slice(7) || '');
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { plan_id } = await request.json();
  if (!plan_id) return NextResponse.json({ error: 'plan_id required' }, { status: 400 });

  const plan = db.prepare('SELECT * FROM subscription_plans WHERE id = ? AND is_active = 1').get(plan_id) as {
    id: number; name: string; duration_days: number; price: number;
  } | undefined;
  if (!plan) return NextResponse.json({ error: 'Plan not found' }, { status: 404 });

  const { KHALTI_SECRET_KEY, KHALTI_API_BASE } = getKhaltiConfig();
  const isTestMode = process.env.KHALTI_TEST_MODE === 'true';

  if (!KHALTI_SECRET_KEY && !isTestMode) {
    return NextResponse.json({
      error: 'Khalti not configured — add KHALTI_SECRET_KEY and KHALTI_PUBLIC_KEY to .env.local, or set KHALTI_TEST_MODE=true'
    }, { status: 503 });
  }

  // Derive base URL from the actual request to match whatever port the server runs on
  const url = new URL(request.url);
  const appUrl = `${url.protocol}//${url.host}`;
  const returnUrl = `${appUrl}/payment/callback`;
  const amountPaise = Math.round(plan.price * 100);
  const orderId = `gym-${user.id}-${plan.id}-${Date.now()}`;

  if (isTestMode) {
    const pidx = `test-${orderId}`;
    db.prepare(
      'INSERT INTO payment_sessions (member_id, plan_id, khalti_pidx, amount, status) VALUES (?, ?, ?, ?, ?)'
    ).run(user.id, plan.id, pidx, plan.price, 'pending');

    return NextResponse.json({
      session_id: 0,
      pidx,
      payment_url: `${returnUrl}?pidx=${pidx}`,
      test_mode: true,
      message: 'Test mode — redirected straight to callback to simulate payment',
    });
  }

  try {
    const khaltiRes = await fetch(`${KHALTI_API_BASE}/epayment/initiate/`, {
      method: 'POST',
      headers: {
        'Authorization': `Key ${KHALTI_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        return_url: returnUrl,
        website_url: appUrl,
        amount: amountPaise,
        purchase_order_id: orderId,
        purchase_order_name: `Gym ${plan.name} Subscription`,
        customer_info: {
          name: user.email.split('@')[0],
          email: user.email,
        },
      }),
    });

    const khaltiData = await khaltiRes.json();
    if (!khaltiRes.ok) {
      console.error('Khalti initiate error:', khaltiData);
      return NextResponse.json({ error: khaltiData.detail || 'Payment initiation failed' }, { status: 502 });
    }

    const session = db.prepare(
      'INSERT INTO payment_sessions (member_id, plan_id, khalti_pidx, amount, status) VALUES (?, ?, ?, ?, ?)'
    ).run(user.id, plan.id, khaltiData.pidx, plan.price, 'pending');

    return NextResponse.json({
      session_id: session.lastInsertRowid,
      pidx: khaltiData.pidx,
      payment_url: khaltiData.payment_url,
    });
  } catch (err) {
    console.error('Khalti initiate exception:', err instanceof Error ? err.message : err);
    return NextResponse.json({
      error: 'Payment service unreachable',
      detail: err instanceof Error ? err.message : String(err),
    }, { status: 502 });
  }
}
