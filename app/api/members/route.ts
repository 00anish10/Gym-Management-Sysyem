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
  const search = searchParams.get('search');

  let members;
  if (search) {
    members = db.prepare(
      `SELECT id, name, email, phone, role, created_at FROM members WHERE name LIKE ? OR email LIKE ? ORDER BY created_at DESC`
    ).all(`%${search}%`, `%${search}%`);
  } else {
    members = db.prepare(
      'SELECT id, name, email, phone, role, created_at FROM members ORDER BY created_at DESC'
    ).all();
  }

  return NextResponse.json(members);
}

export async function POST(request: Request) {
  initDB();
  const user = getUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { name, email, phone, password } = await request.json();
  if (!name || !email || !password) {
    return NextResponse.json({ error: 'Name, email, password required' }, { status: 400 });
  }

  const existing = db.prepare('SELECT id FROM members WHERE email = ?').get(email);
  if (existing) return NextResponse.json({ error: 'Email exists' }, { status: 409 });

  const { hashPassword } = await import('@/lib/auth');
  const hashed = hashPassword(password);
  const result = db.prepare(
    'INSERT INTO members (name, email, phone, password) VALUES (?, ?, ?, ?)'
  ).run(name, email, phone || null, hashed);

  const member = db.prepare('SELECT id, name, email, phone, role, created_at FROM members WHERE id = ?').get(result.lastInsertRowid);

  return NextResponse.json(member, { status: 201 });
}
