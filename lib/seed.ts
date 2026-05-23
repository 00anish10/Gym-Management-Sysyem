import db, { initDB } from '@/lib/db';
import { hashPassword } from '@/lib/auth';

initDB();

const stmt = db.prepare('SELECT COUNT(*) as count FROM subscription_plans');
const { count } = stmt.get() as { count: number };

if (count === 0) {
  const insert = db.prepare(
    'INSERT INTO subscription_plans (name, duration_days, price, description) VALUES (?, ?, ?, ?)'
  );

  insert.run('Monthly', 30, 49.99, 'Full gym access for one month');
  insert.run('Quarterly', 90, 129.99, 'Full gym access for three months');
  insert.run('Yearly', 365, 399.99, 'Full gym access for one year');
  insert.run('Day Pass', 1, 9.99, 'One day gym access');

  console.log('Subscription plans seeded.');
}

const adminCheck = db.prepare('SELECT COUNT(*) as count FROM members WHERE role = ?');
const { count: adminCount } = adminCheck.get('admin') as { count: number };

if (adminCount === 0) {
  db.prepare(
    'INSERT INTO members (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)'
  ).run('Admin', 'admin@gym.com', '555-0000', hashPassword('admin123'), 'admin');

  console.log('Admin user created (admin@gym.com / admin123).');
}

console.log('Seed complete.');
db.close();
