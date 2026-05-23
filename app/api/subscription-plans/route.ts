import db, { initDB } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { NextResponse } from 'next/server';

function getUser(request: Request) {
  const auth = request.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7));
}

export async function GET() {
  initDB();
  const plans = db.prepare(
    'SELECT * FROM subscription_plans ORDER BY price ASC'
  ).all();
  return NextResponse.json(plans);
}

export async function POST(request: Request) {
  initDB();
  const user = getUser(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { name, duration_days, price, description } = await request.json();

  if (!name || !duration_days || !price) {
    return NextResponse.json({ error: 'Name, duration_days, and price required' }, { status: 400 });
  }

  const result = db.prepare(
    'INSERT INTO subscription_plans (name, duration_days, price, description) VALUES (?, ?, ?, ?)'
  ).run(name, duration_days, price, description || null);

  const plan = db.prepare('SELECT * FROM subscription_plans WHERE id = ?').get(result.lastInsertRowid);
  return NextResponse.json(plan, { status: 201 });
}
