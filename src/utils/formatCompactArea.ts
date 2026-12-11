// Compact listing cards: use the CMS numeric area when available, otherwise its text.
export function formatCompactArea(areaValue: unknown, areaText: unknown): string {
  if (areaValue != null && String(areaValue).trim() !== '') {
    const n = Number(areaValue);
    if (Number.isFinite(n) && n > 0) return n.toLocaleString('vi-VN', { maximumFractionDigits: 3 }) + ' m²';
  }
  const raw = String(areaText ?? '').trim();
  if (!raw) return '';
  const value = raw.replace(/\s*(?:m²|m2|㎡|mét vuông)$/iu, '').trim();
  if (/^\d+(?:[.,]\d+)?$/.test(value)) return value.replace('.', ',') + ' m²';
  return /m²|m2|㎡|mét vuông/iu.test(raw) ? raw : '';
}
