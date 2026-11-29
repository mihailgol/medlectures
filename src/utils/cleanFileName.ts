/**
 * Utility to decode any UTF-8 filenames that were interpreted as Latin-1 (mojibake).
 * For example: 'ÐžÐ»Ð»...pdf' -> 'Олл...pdf'
 */
export function cleanFileName(name?: string): string {
  if (!name) return '';
  if (/[\u00C0-\u00FF]/.test(name)) {
    try {
      const fixed = decodeURIComponent(escape(name));
      if (fixed && !fixed.includes('\uFFFD') && /[\u0400-\u04FF]/.test(fixed)) {
        return fixed;
      }
    } catch {}
  }
  return name;
}
