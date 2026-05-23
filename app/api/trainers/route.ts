import db, { initDB } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { NextResponse } from 'next/server';

function getUser(req: Request) {
  const auth = req.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7));
}

export async function GET() {
  initDB();
  const trainers = db.prepare(`
    SELECT t.*, COUNT(tm.id) as member_count
    FROM trainers t
    LEFT JOIN trainer_members tm ON t.id = tm.trainer_id
    GROUP BY t.id
    ORDER BY t.rating DESC
  `).all();
  return NextResponse.json(trainers);
}

export async function POST(req: Request) {
  initDB();
  const user = getUser(req);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { name, email, phone, specialty, rating, bio } = await req.json();
  if (!name) return NextResponse.json({ error: 'Name required' }, { status: 400 });

  const result = db.prepare(
    'INSERT INTO trainers (name, email, phone, specialty, rating, bio) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(name, email || null, phone || null, specialty || null, rating || 0, bio || null);

  const trainer = db.prepare('SELECT * FROM trainers WHERE id = ?').get(result.lastInsertRowid);
  return NextResponse.json(trainer, { status: 201 });
}
