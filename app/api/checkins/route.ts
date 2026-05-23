import db, { initDB } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { NextResponse } from 'next/server';

function getUser(request: Request) {
  const auth = request.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7));
}

export async function GET(request: Request) {
  initDB();
  const user = getUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const searchParams = new URL(request.url).searchParams;
  const memberId = searchParams.get('member_id');
  const today = searchParams.get('today');

  let checkins;
  if (today) {
    checkins = db.prepare(
      `SELECT c.*, m.name as member_name
       FROM check_ins c
       JOIN members m ON c.member_id = m.id
       WHERE date(c.check_in_time) = date('now')
       ORDER BY c.check_in_time DESC`
    ).all();
  } else if (memberId) {
    checkins = db.prepare(
      'SELECT * FROM check_ins WHERE member_id = ? ORDER BY check_in_time DESC LIMIT 20'
    ).all(memberId);
  } else {
    checkins = db.prepare(
      `SELECT c.*, m.name as member_name
       FROM check_ins c
       JOIN members m ON c.member_id = m.id
       ORDER BY c.check_in_time DESC LIMIT 50`
    ).all();
  }

  return NextResponse.json(checkins);
}
