import db, { initDB } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { NextResponse } from 'next/server';

function getUser(req: Request) {
  const auth = req.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7));
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  initDB();
  const { id } = await params;
  const trainer = db.prepare('SELECT * FROM trainers WHERE id = ?').get(id);
  if (!trainer) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const members = db.prepare(`
    SELECT m.id, m.name, m.email, m.phone, tm.assigned_at
    FROM trainer_members tm
    JOIN members m ON tm.member_id = m.id
    WHERE tm.trainer_id = ?
  `).all(id);

  return NextResponse.json({ ...trainer as object, members });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  initDB();
  const user = getUser(req);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const { member_id, action } = await req.json();

  if (action === 'assign') {
    db.prepare('INSERT OR IGNORE INTO trainer_members (trainer_id, member_id) VALUES (?, ?)').run(id, member_id);
  } else if (action === 'remove') {
    db.prepare('DELETE FROM trainer_members WHERE trainer_id = ? AND member_id = ?').run(id, member_id);
  }

  const trainer = db.prepare('SELECT * FROM trainers WHERE id = ?').get(id);
  const members = db.prepare(`
    SELECT m.id, m.name, m.email, m.phone, tm.assigned_at
    FROM trainer_members tm JOIN members m ON tm.member_id = m.id WHERE tm.trainer_id = ?
  `).all(id);

  return NextResponse.json({ ...trainer as object, members });
}
