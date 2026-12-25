export type WheelOutcome = 'discount' | 'retry' | 'none';

export interface WheelSegment {
  id: string;
  label: string;
  sublabel: string;
  type: WheelOutcome;
  discountPercent: number;
  weight: number; // Suma total: 100
  bgColor: string;
  textColor: string;
  subColor: string;
}

export interface WheelCacheState {
  played: boolean;
  discountPercent: number;
  outcome: 'discount' | 'none';
  spunAt: number;
}

export const WHEEL_STORAGE_KEY = 'bazar_navideno_wheel_v1';
export const WHEEL_COOKIE_NAME = 'bazar_wheel_v1';
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 días

/**
 * Probabilidades exactas (total = 100):
 * - 25% OFF: 10%
 * - 15% OFF: 20%
 * - 10% OFF: 20%
 * - 5% OFF:  30%
 * - Vuelve a girar: 10%
 * - Sin premio: 10%
 */
export const WHEEL_SEGMENTS: WheelSegment[] = [
  {
    id: 'off-25',
    label: '25% OFF',
    sublabel: '¡Premio mayor!',
    type: 'discount',
    discountPercent: 25,
    weight: 10,
    bgColor: '#FFF3A9',
    textColor: '#071A2F',
    subColor: '#2D6A4A',
  },
  {
    id: 'none',
    label: 'Sin premio',
    sublabel: 'Suerte la próxima',
    type: 'none',
    discountPercent: 0,
    weight: 10,
    bgColor: '#071A2F',
    textColor: '#ECEAD9',
    subColor: '#76AFDD',
  },
  {
    id: 'off-15',
    label: '15% OFF',
    sublabel: 'En tu carrito',
    type: 'discount',
    discountPercent: 15,
    weight: 20,
    bgColor: '#D90D0D',
    textColor: '#FFFFFF',
    subColor: '#FFF3A9',
  },
  {
    id: 'off-5',
    label: '5% OFF',
    sublabel: 'En tu carrito',
    type: 'discount',
    discountPercent: 5,
    weight: 30,
    bgColor: '#2D6A4A',
    textColor: '#FFFFFF',
    subColor: '#FFF3A9',
  },
  {
    id: 'retry',
    label: 'Vuelve a girar',
    sublabel: '¡Otro intento!',
    type: 'retry',
    discountPercent: 0,
    weight: 10,
    bgColor: '#76AFDD',
    textColor: '#071A2F',
    subColor: '#071A2F',
  },
  {
    id: 'off-10',
    label: '10% OFF',
    sublabel: 'En tu carrito',
    type: 'discount',
    discountPercent: 10,
    weight: 20,
    bgColor: '#ECEAD9',
    textColor: '#D90D0D',
    subColor: '#071A2F',
  },
];

export function pickWeightedSegment(): { segment: WheelSegment; index: number } {
  const totalWeight = WHEEL_SEGMENTS.reduce((sum, seg) => sum + seg.weight, 0);
  const roll = Math.random() * totalWeight;
  let cumulative = 0;

  for (let i = 0; i < WHEEL_SEGMENTS.length; i++) {
    cumulative += WHEEL_SEGMENTS[i].weight;
    if (roll < cumulative) {
      return { segment: WHEEL_SEGMENTS[i], index: i };
    }
  }

  return {
    segment: WHEEL_SEGMENTS[WHEEL_SEGMENTS.length - 1],
    index: WHEEL_SEGMENTS.length - 1,
  };
}

function parseWheelCache(raw: string | null): WheelCacheState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<WheelCacheState>;
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      parsed.played !== true ||
      typeof parsed.discountPercent !== 'number' ||
      (parsed.outcome !== 'discount' && parsed.outcome !== 'none')
    ) {
      return null;
    }

    const allowedDiscounts = new Set([0, 5, 10, 15, 25]);
    const safeDiscount = allowedDiscounts.has(parsed.discountPercent)
      ? parsed.discountPercent
      : 0;

    return {
      played: true,
      discountPercent: parsed.outcome === 'discount' ? safeDiscount : 0,
      outcome: parsed.outcome,
      spunAt: typeof parsed.spunAt === 'number' ? parsed.spunAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function loadWheelCache(): WheelCacheState | null {
  try {
    const fromStorage = parseWheelCache(localStorage.getItem(WHEEL_STORAGE_KEY));
    if (fromStorage) return fromStorage;
  } catch {
    // Fallback a cookie si localStorage está restringido
  }

  try {
    const fromCookie = parseWheelCache(readCookie(WHEEL_COOKIE_NAME));
    if (fromCookie) {
      // Resincronizar localStorage si fue borrado parcialmente
      try {
        localStorage.setItem(WHEEL_STORAGE_KEY, JSON.stringify(fromCookie));
      } catch {
        // Ignorar
      }
      return fromCookie;
    }
  } catch {
    // Ignorar
  }

  return null;
}

export function saveWheelCache(state: WheelCacheState): void {
  const serialized = JSON.stringify(state);
  try {
    localStorage.setItem(WHEEL_STORAGE_KEY, serialized);
  } catch {
    // Ignorar errores de cuota o modo privado
  }

  try {
    document.cookie = `${WHEEL_COOKIE_NAME}=${encodeURIComponent(serialized)}; max-age=${COOKIE_MAX_AGE_SECONDS}; path=/; SameSite=Lax`;
  } catch {
    // Ignorar si las cookies están bloqueadas
  }
}

export function calculateCartTotals(
  subtotal: number,
  discountPercent: number
): {
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  finalTotal: number;
} {
  const safeSubtotal = Number.isFinite(subtotal) && subtotal > 0 ? subtotal : 0;
  const safePercent =
    Number.isFinite(discountPercent) && discountPercent > 0
      ? Math.min(discountPercent, 100)
      : 0;

  const discountAmount =
    Math.round(safeSubtotal * (safePercent / 100) * 100) / 100;
  const finalTotal = Math.max(
    0,
    Math.round((safeSubtotal - discountAmount) * 100) / 100
  );

  return {
    subtotal: safeSubtotal,
    discountPercent: safePercent,
    discountAmount,
    finalTotal,
  };
}
