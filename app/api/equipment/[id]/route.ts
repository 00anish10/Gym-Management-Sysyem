import db, { initDB } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { NextResponse } from 'next/server';

function getUser(req: Request) {
  const auth = req.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7));
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  initDB();
  const user = getUser(req);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const { condition, service_due_date, notes } = await req.json();

  const existing = db.prepare('SELECT id FROM equipment WHERE id = ?').get(id);
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const updates: string[] = [];
  const values: (string | number | null)[] = [];
  if (condition) { updates.push('condition = ?'); values.push(condition); }
  if (service_due_date) { updates.push('service_due_date = ?'); values.push(service_due_date); }
  if (notes !== undefined) { updates.push('notes = ?'); values.push(notes); }
  if (updates.length === 0) return NextResponse.json({ error: 'No fields to update' }, { status: 400 });

  values.push(id);
  db.prepare(`UPDATE equipment SET ${updates.join(', ')} WHERE id = ?`).run(...values);

  const item = db.prepare('SELECT * FROM equipment WHERE id = ?').get(id);
  return NextResponse.json(item);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  initDB();
  const user = getUser(req);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  db.prepare('DELETE FROM equipment WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
