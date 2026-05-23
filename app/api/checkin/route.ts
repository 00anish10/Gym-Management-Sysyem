import db, { initDB } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { NextResponse } from 'next/server';

function getUser(request: Request) {
  const auth = request.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7));
}

export async function POST(request: Request) {
  initDB();
  const user = getUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { member_id } = await request.json();

  if (!member_id) {
    return NextResponse.json({ error: 'member_id required' }, { status: 400 });
  }

  const member = db.prepare('SELECT id FROM members WHERE id = ?').get(member_id);
  if (!member) return NextResponse.json({ error: 'Member not found' }, { status: 404 });

  const activeSub = db.prepare(
    "SELECT * FROM member_subscriptions WHERE member_id = ? AND status = 'active' AND end_date >= date('now')"
  ).get(member_id);

  if (!activeSub) {
    return NextResponse.json({ error: 'No active subscription' }, { status: 403 });
  }

  const result = db.prepare('INSERT INTO check_ins (member_id) VALUES (?)').run(member_id);
  const checkin = db.prepare('SELECT * FROM check_ins WHERE id = ?').get(result.lastInsertRowid);

  return NextResponse.json(checkin, { status: 201 });
}
