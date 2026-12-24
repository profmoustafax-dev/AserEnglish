/**
 * Dual-target URL routing for Project Aser: Prep 3 English.
 * - On AI Studio / local dev: uses same-origin relative `/api/*`
 * - On GitHub Pages static PWA: uses `VITE_API_BASE_URL` (shared Vercel fra1 bridge)
 * - Static assets always resolve through `import.meta.env.BASE_URL` (never root-relative)
 */

export const SUBJECT_ID = 'english-prep3' as const;
export const STUDENT_ALIAS = 'Aser' as const;
export const EXAM_LANGUAGE = 'en' as const;
export const TOTAL_MARKS = 30 as const;
export const EXAM_DURATION_MINUTES = 120 as const;
export const EXAM_DATE_ISO = '2027-01-18T09:00:00+02:00' as const;
export const SHARED_BRIDGE_FALLBACK = 'https://cinderella-science.vercel.app';

export function getApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host.endsWith('.ai.studio') || host.endsWith('.run.app') || host === 'localhost' || host === '127.0.0.1') {
      return '';
    }
    if (configured) return configured;
    if (host.endsWith('github.io')) return SHARED_BRIDGE_FALLBACK;
  }
  return configured;
}

export function apiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl();
  return base ? `${base}${cleanPath}` : cleanPath;
}

export function assetUrl(relPath: string): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const cleanRel = relPath.replace(/^\/+/, '');
  return `${base}/${cleanRel}`;
}

export function getDaysUntilExam(now = new Date()): number {
  const examDate = new Date(EXAM_DATE_ISO);
  const diffMs = examDate.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}
