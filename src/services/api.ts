import { APPS_SCRIPT_URL } from '../config';
import { DEMO_PRODUCTS } from '../data/demoProducts';
import { OrderResponse, OrderSubmission, Product, ProductStatus } from '../types';

export interface FetchProductsResult {
  products: Product[];
  isDemo: boolean;
}

function normalizeStatus(raw: unknown): ProductStatus {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'reservado') return 'Reservado';
  if (val === 'agotado' || val === 'vendido') return 'Agotado';
  return 'Disponible';
}

export async function fetchProducts(): Promise<FetchProductsResult> {
  if (!APPS_SCRIPT_URL) {
    return { products: DEMO_PRODUCTS, isDemo: true };
  }

  const separator = APPS_SCRIPT_URL.includes('?') ? '&' : '?';
  const url = `${APPS_SCRIPT_URL}${separator}action=products&t=${Date.now()}`;

  const response = await fetch(url, {
    method: 'GET',
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error('No se pudo cargar el catálogo desde Google Sheets.');
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.products)) {
    throw new Error('Formato inesperado al leer el catálogo.');
  }

  const products: Product[] = data.products
    .filter((item: Record<string, unknown>) => item && item.id && item.name)
    .map((item: Record<string, unknown>) => {
      const photos = Array.isArray(item.photos)
        ? item.photos.map((p) => String(p).trim()).filter(Boolean)
        : String(item.photos || '')
            .split(/[\n,]+/)
            .map((p) => p.trim())
            .filter(Boolean);

      return {
        id: String(item.id).trim(),
        name: String(item.name).trim(),
        price: Number(item.price) || 0,
        category: String(item.category || 'General').trim(),
        description: String(item.description || '').trim(),
        photos,
        status: normalizeStatus(item.status),
      };
    });

  return { products, isDemo: false };
}

export async function submitOrder(
  payload: OrderSubmission
): Promise<OrderResponse> {
  if (!APPS_SCRIPT_URL) {
    await new Promise((r) => setTimeout(r, 900));
    return {
      ok: true,
      orderId: `DEMO-${Math.floor(1000 + Math.random() * 9000)}`,
    };
  }

  // IMPORTANTE: Se envía como text/plain para evitar preflight CORS (OPTIONS) en Google Apps Script
  const response = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error('No se pudo enviar el pedido. Intenta de nuevo.');
  }

  const data = (await response.json()) as OrderResponse;
  return data;
}
