import { CURRENCY_SYMBOL } from '../config';

export function formatLempiras(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('es-HN', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);

  return `${CURRENCY_SYMBOL} ${formatted}`;
}

export function getOriginalPrice(price: number): number {
  const safe = Number.isFinite(price) ? price : 0;
  const raw = Math.round(safe * 1.25);
  const rounded = Math.round(raw / 5) * 5;
  return rounded > safe ? rounded : rounded + 5;
}
