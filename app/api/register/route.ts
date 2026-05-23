import db, { initDB } from '@/lib/db';
import { hashPassword, generateToken } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  initDB();
  const { name, email, phone, password } = await request.json();

  if (!name || !email || !password) {
    return NextResponse.json({ error: 'Name, email, and password required' }, { status: 400 });
  }

  const existing = db.prepare('SELECT id FROM members WHERE email = ?').get(email);
  if (existing) {
    return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
  }

  const hashed = hashPassword(password);
  const result = db.prepare(
    'INSERT INTO members (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)'
  ).run(name, email, phone || null, hashed, 'member');

  const member = db.prepare('SELECT id, name, email, role FROM members WHERE id = ?').get(result.lastInsertRowid) as {
    id: number; name: string; email: string; role: string;
  };

  const token = generateToken(member);

  return NextResponse.json({ member, token }, { status: 201 });
}
