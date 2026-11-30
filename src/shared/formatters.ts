const currencyFormatters = new Map<string, Intl.NumberFormat>();
const NAME_SUFFIXES = new Set(['JR', 'JR.', 'SR', 'SR.', 'II', 'III', 'IV']);

function getCurrencyFormatter(currency: string): Intl.NumberFormat | null {
  const key = currency.toUpperCase();
  const cached = currencyFormatters.get(key);
  if (cached) {
    return cached;
  }

  try {
    const formatter = new Intl.NumberFormat('es-EC', {
      style: 'currency',
      currency: key,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    currencyFormatters.set(key, formatter);
    return formatter;
  } catch {
    return null;
  }
}

export function formatPrice(price: number, currency = 'USD'): string {
  const safePrice = Number.isFinite(price) ? price : 0;
  const formatter = getCurrencyFormatter(currency);
  if (formatter) {
    return formatter.format(safePrice);
  }
  return `$${safePrice.toFixed(2)}`;
}

function firstChar(word: string): string {
  const chars = Array.from(word);
  return chars[0] ?? '';
}

export function getInitials(fullName: string): string {
  const rawParts = fullName.trim().split(/\s+/).filter(Boolean);
  if (rawParts.length === 0) {
    return '?';
  }

  const parts = rawParts.filter(
    (part, index) => index === 0 || !NAME_SUFFIXES.has(part.toUpperCase())
  );

  if (parts.length === 1) {
    return Array.from(parts[0]).slice(0, 2).join('').toUpperCase();
  }

  return `${firstChar(parts[0])}${firstChar(parts[parts.length - 1])}`.toUpperCase();
}
