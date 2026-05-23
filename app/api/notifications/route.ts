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
  const notifications = db.prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50').all();
  return NextResponse.json(notifications);
}

export async function POST(req: Request) {
  initDB();
  const user = getUser(req);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { type, title, message, severity } = await req.json();
  if (!type || !title) return NextResponse.json({ error: 'type and title required' }, { status: 400 });

  const result = db.prepare(
    'INSERT INTO notifications (type, title, message, severity) VALUES (?, ?, ?, ?)'
  ).run(type, title, message || null, severity || 'info');

  const notif = db.prepare('SELECT * FROM notifications WHERE id = ?').get(result.lastInsertRowid);
  return NextResponse.json(notif, { status: 201 });
}

export async function PATCH(req: Request) {
  initDB();
  const user = getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id, is_read } = await req.json();
  if (id) {
    db.prepare('UPDATE notifications SET is_read = ? WHERE id = ?').run(is_read ? 1 : 0, id);
  } else {
    db.prepare('UPDATE notifications SET is_read = 1').run();
  }

  return NextResponse.json({ success: true });
}
