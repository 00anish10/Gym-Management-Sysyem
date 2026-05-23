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

  let workouts;
  if (memberId) {
    workouts = db.prepare(
      'SELECT * FROM workouts WHERE member_id = ? ORDER BY date DESC, created_at DESC'
    ).all(memberId);
  } else {
    workouts = db.prepare(
      'SELECT w.*, m.name as member_name FROM workouts w JOIN members m ON w.member_id = m.id ORDER BY w.date DESC LIMIT 50'
    ).all();
  }

  return NextResponse.json(workouts);
}

export async function POST(req: Request) {
  initDB();
  const user = getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { member_id, exercise, sets, reps, weight, date } = await req.json();
  if (!member_id || !exercise) return NextResponse.json({ error: 'member_id and exercise required' }, { status: 400 });

  const result = db.prepare(
    'INSERT INTO workouts (member_id, exercise, sets, reps, weight, date) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(member_id, exercise, sets || null, reps || null, weight || null, date || new Date().toISOString().split('T')[0]);

  const workout = db.prepare('SELECT * FROM workouts WHERE id = ?').get(result.lastInsertRowid);
  return NextResponse.json(workout, { status: 201 });
}
