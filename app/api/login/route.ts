import db, { initDB } from '@/lib/db';
import { verifyPassword, generateToken } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  initDB();
  const { email, password } = await request.json();

  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password required' }, { status: 400 });
  }

  const member = db.prepare('SELECT * FROM members WHERE email = ?').get(email) as {
    id: number; name: string; email: string; password: string; role: string;
  } | undefined;

  if (!member || !verifyPassword(password, member.password)) {
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }

  const token = generateToken({ id: member.id, email: member.email, role: member.role });

  return NextResponse.json({
    member: { id: member.id, name: member.name, email: member.email, role: member.role },
    token,
  });
}
