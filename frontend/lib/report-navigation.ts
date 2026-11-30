import type { ComplaintCategory, Role } from '@/types';

export const reportCategories: ComplaintCategory[] = [
  'POTHOLE', 'ROAD_DAMAGE', 'WATER_LEAKAGE', 'DRAINAGE', 'STREETLIGHT',
  'OVERFLOWING_DUSTBIN', 'ILLEGAL_GARBAGE_DUMPING', 'UNCOLLECTED_GARBAGE',
  'GARBAGE_BLOCKING_DRAIN', 'OPEN_GARBAGE_DUMP', 'MISSED_GARBAGE_COLLECTION',
  'GENERAL_WASTE_MANAGEMENT', 'GARBAGE', 'OTHER',
];

export function validCategory(value: string | null) {
  return reportCategories.find(category => category === value);
}

export function reportPath(category?: string | null) {
  const selected = validCategory(category ?? null);
  return selected ? '/complaints/new?category=' + selected : '/complaints/new';
}

// Rebuild the destination from known routes and category values.
export function safeTask(raw: string | null) {
  if (raw === '/dashboard') return raw;
  if (!raw || raw.split('?')[0] !== '/complaints/new') return '';
  return reportPath(new URLSearchParams(raw.slice(raw.indexOf('?') + 1)).get('category'));
}

export function authPath(page: 'login' | 'register', task: string) {
  const safe = safeTask(task);
  return '/' + page + (safe ? '?next=' + encodeURIComponent(safe) : '');
}

export function afterAuth(task: string, role: Role) {
  if (role === 'ADMIN' && (!task || task === '/dashboard')) return '/admin/dashboard';
  return safeTask(task) || '/dashboard';
}
