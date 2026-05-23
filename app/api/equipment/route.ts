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
  const items = db.prepare('SELECT * FROM equipment ORDER BY service_due_date ASC').all();
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  initDB();
  const user = getUser(req);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { name, category, condition, purchase_date, service_due_date, notes } = await req.json();
  if (!name) return NextResponse.json({ error: 'Name required' }, { status: 400 });

  const result = db.prepare(
    'INSERT INTO equipment (name, category, condition, purchase_date, service_due_date, notes) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(name, category || null, condition || 'good', purchase_date || null, service_due_date || null, notes || null);

  const item = db.prepare('SELECT * FROM equipment WHERE id = ?').get(result.lastInsertRowid);
  return NextResponse.json(item, { status: 201 });
}
