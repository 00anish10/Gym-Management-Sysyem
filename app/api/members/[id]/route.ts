import db, { initDB } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { NextResponse } from 'next/server';

function getUser(request: Request) {
  const auth = request.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7));
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  initDB();
  const user = getUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const member = db.prepare(
    'SELECT id, name, email, phone, role, created_at, weight, height, body_fat, goal FROM members WHERE id = ?'
  ).get(id);

  if (!member) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const subscriptions = db.prepare(
    `SELECT ms.*, sp.name as plan_name, sp.duration_days, sp.price
     FROM member_subscriptions ms
     JOIN subscription_plans sp ON ms.plan_id = sp.id
     WHERE ms.member_id = ?
     ORDER BY ms.created_at DESC`
  ).all(id);

  const checkins = db.prepare(
    'SELECT * FROM check_ins WHERE member_id = ? ORDER BY check_in_time DESC LIMIT 20'
  ).all(id);

  const workouts = db.prepare(
    'SELECT * FROM workouts WHERE member_id = ? ORDER BY date DESC, created_at DESC LIMIT 20'
  ).all(id);

  return NextResponse.json({ ...member as object, subscriptions, checkins, workouts });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  initDB();
  const user = getUser(request);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const { weight, height, body_fat, goal, name, email, phone } = await request.json();

  const member = db.prepare('SELECT id FROM members WHERE id = ?').get(id);
  if (!member) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const updates: string[] = [];
  const values: (string | number | null)[] = [];

  if (weight !== undefined) { updates.push('weight = ?'); values.push(weight); }
  if (height !== undefined) { updates.push('height = ?'); values.push(height); }
  if (body_fat !== undefined) { updates.push('body_fat = ?'); values.push(body_fat); }
  if (goal !== undefined) { updates.push('goal = ?'); values.push(goal); }
  if (name !== undefined) { updates.push('name = ?'); values.push(name); }
  if (email !== undefined) { updates.push('email = ?'); values.push(email); }
  if (phone !== undefined) { updates.push('phone = ?'); values.push(phone); }

  if (updates.length === 0) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
  }

  values.push(id);
  db.prepare(`UPDATE members SET ${updates.join(', ')} WHERE id = ?`).run(...values);

  const updated = db.prepare(
    'SELECT id, name, email, phone, role, created_at, weight, height, body_fat, goal FROM members WHERE id = ?'
  ).get(id);

  return NextResponse.json(updated);
}
