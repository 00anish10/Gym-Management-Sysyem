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
  const date = searchParams.get('date') || new Date().toISOString().split('T')[0];

  let records;
  if (memberId) {
    records = db.prepare(
      'SELECT * FROM check_ins WHERE member_id = ? AND date(check_in_time) = ? ORDER BY check_in_time DESC'
    ).all(memberId, date);
  } else {
    records = db.prepare(`
      SELECT c.*, m.name as member_name,
        CASE WHEN c.check_out_time IS NOT NULL
          THEN ROUND((julianday(c.check_out_time) - julianday(c.check_in_time)) * 24 * 60, 0)
          ELSE NULL
        END as duration_minutes
      FROM check_ins c
      JOIN members m ON c.member_id = m.id
      WHERE date(c.check_in_time) = ?
      ORDER BY c.check_in_time DESC
    `).all(date);
  }

  return NextResponse.json(records);
}

export async function PATCH(req: Request) {
  initDB();
  const user = getUser(req);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id, check_out_time } = await req.json();
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  db.prepare('UPDATE check_ins SET check_out_time = ? WHERE id = ?').run(
    check_out_time || new Date().toISOString(), id
  );

  const record = db.prepare('SELECT * FROM check_ins WHERE id = ?').get(id);
  return NextResponse.json(record);
}
