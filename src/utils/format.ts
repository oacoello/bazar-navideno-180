import { CURRENCY_SYMBOL } from '../config';

export function formatLempiras(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('es-HN', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);

  return `${CURRENCY_SYMBOL} ${formatted}`;
}
