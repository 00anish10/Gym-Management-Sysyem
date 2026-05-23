import db, { initDB } from '@/lib/db';
import { verifyToken } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  initDB();
  const user = verifyToken(req.headers.get('authorization')?.slice(7) || '');
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const settings = db.prepare('SELECT * FROM settings WHERE member_id = ?').get(user.id);
  if (!settings) {
    db.prepare('INSERT INTO settings (member_id) VALUES (?)').run(user.id);
    return NextResponse.json({
      notifications_enabled: 1,
      two_factor_enabled: 0,
      biometrics_enabled: 0,
      cctv_enabled: 0,
      data_backup_enabled: 0,
    });
  }
  return NextResponse.json(settings);
}

export async function PATCH(req: Request) {
  initDB();
  const user = verifyToken(req.headers.get('authorization')?.slice(7) || '');
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { notifications_enabled, two_factor_enabled, biometrics_enabled, cctv_enabled, data_backup_enabled } = await req.json();

  const existing = db.prepare('SELECT id FROM settings WHERE member_id = ?').get(user.id);
  if (existing) {
    db.prepare(`
      UPDATE settings SET
        notifications_enabled = COALESCE(?, notifications_enabled),
        two_factor_enabled = COALESCE(?, two_factor_enabled),
        biometrics_enabled = COALESCE(?, biometrics_enabled),
        cctv_enabled = COALESCE(?, cctv_enabled),
        data_backup_enabled = COALESCE(?, data_backup_enabled)
      WHERE member_id = ?
    `).run(
      notifications_enabled ?? null,
      two_factor_enabled ?? null,
      biometrics_enabled ?? null,
      cctv_enabled ?? null,
      data_backup_enabled ?? null,
      user.id
    );
  } else {
    db.prepare(`
      INSERT INTO settings (member_id, notifications_enabled, two_factor_enabled, biometrics_enabled, cctv_enabled, data_backup_enabled)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      user.id,
      notifications_enabled ?? 1,
      two_factor_enabled ?? 0,
      biometrics_enabled ?? 0,
      cctv_enabled ?? 0,
      data_backup_enabled ?? 0
    );
  }

  const settings = db.prepare('SELECT * FROM settings WHERE member_id = ?').get(user.id);
  return NextResponse.json(settings);
}
