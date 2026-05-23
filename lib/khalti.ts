const KHALTI_SECRET_KEY = process.env.KHALTI_SECRET_KEY || '';
const KHALTI_PUBLIC_KEY = process.env.KHALTI_PUBLIC_KEY || '';
const KHALTI_API_BASE = process.env.KHALTI_API_BASE || 'https://a.khalti.com/api/v2';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export function getKhaltiConfig() {
  return { KHALTI_SECRET_KEY, KHALTI_PUBLIC_KEY, KHALTI_API_BASE, APP_URL };
}

export function paymentMethodLabel(method: string | null): string {
  const map: Record<string, string> = {
    khalti: 'Khalti',
    cash: 'Cash',
    card: 'Card',
    bank: 'Bank Transfer',
  };
  return map[method || ''] || method || '—';
}
