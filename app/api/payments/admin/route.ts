import db, { initDB } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  initDB();
  const user = verifyToken(request.headers.get('authorization')?.slice(7) || '');
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const sessions = db.prepare(`
    SELECT ps.*, m.name as member_name, sp.name as plan_name
    FROM payment_sessions ps
    LEFT JOIN members m ON ps.member_id = m.id
    LEFT JOIN subscription_plans sp ON ps.plan_id = sp.id
    ORDER BY ps.created_at DESC
  `).all();

  return NextResponse.json(sessions);
}
