const DEFAULT_SITE_URL = 'https://siripku.com';

/** Canonical public site origin (no trailing slash). */
export function getSiteUrl(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || DEFAULT_SITE_URL;
  return url.replace(/\/+$/, '');
}

export function absoluteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getSiteUrl()}${normalized}`;
}

/** Rewrite legacy siripku.id URLs (e.g. from older DB records) to the active site origin. */
export function normalizeSiteDomain(value: string): string {
  return value.replace(/https?:\/\/(?:export\.)?siripku\.id/gi, getSiteUrl());
}
