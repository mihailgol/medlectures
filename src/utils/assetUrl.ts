/**
 * Resolves static asset URLs relative to Vite base path,
 * ensuring links work both on localhost and subpath hosting (e.g. GitHub Pages).
 */
export function resolveAssetUrl(url?: string): string {
  if (!url) return '#';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
    return url;
  }
  const base = import.meta.env.BASE_URL || './';
  const cleanUrl = url.startsWith('/') ? url.slice(1) : url;
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}${cleanUrl}`;
}
