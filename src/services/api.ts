import { APPS_SCRIPT_URL } from '../config';
import { DEMO_PRODUCTS } from '../data/demoProducts';
import {
  NewProductResponse,
  NewProductSubmission,
  OrderResponse,
  OrderSubmission,
  Product,
  ProductStatus,
  SaleRecord,
  SaleUpdateResponse,
  SaleUpdateSubmission,
} from '../types';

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

export interface FetchSalesResult {
  sales: SaleRecord[];
  isDemo: boolean;
}

function parseDeliveredCheckbox(raw: unknown): boolean {
  if (typeof raw === 'boolean') return raw;
  return String(raw || '').trim().toLowerCase() === 'true';
}

export async function fetchSales(pin: string): Promise<FetchSalesResult> {
  if (!APPS_SCRIPT_URL) {
    if (pin.trim() !== '18026') {
      throw new Error('PIN incorrecto.');
    }
    return {
      isDemo: true,
      sales: [
        {
          timestamp: '2026-12-23 09:15',
          orderId: 'BZ-1223-0915-101',
          customerName: 'María López',
          customerPhone: '9988-7766',
          bacAccountUsed: '793174670 - Oscar Andres Coello Avila',
          itemIds: 'BN-001, BN-002',
          itemsSummary:
            'Camisa Columbia cuadriculada Talla L (L 100) | Calculadora CASIO (L 250)',
          total: 350,
          receiptUrl: '',
          paymentStatus: 'Verificado',
          delivered: true,
          deliveryLocation: 'Iglesia 180°',
          deliveryNotes: 'Entregado en culto',
        },
        {
          timestamp: '2026-12-23 10:02',
          orderId: 'BZ-1223-1002-204',
          customerName: 'Carlos Méndez',
          customerPhone: '3344-5566',
          bacAccountUsed: 'Efectivo al entregar',
          itemIds: 'BN-048',
          itemsSummary: 'Tenis Polo Sport Talla 10 (L 400)',
          total: 400,
          receiptUrl: 'Pago en efectivo (sin comprobante)',
          paymentStatus: 'Pendiente de verificar',
          delivered: false,
          deliveryLocation: '',
          deliveryNotes: '',
        },
      ],
    };
  }

  const separator = APPS_SCRIPT_URL.includes('?') ? '&' : '?';
  const url = `${APPS_SCRIPT_URL}${separator}action=sales&pin=${encodeURIComponent(
    pin.trim()
  )}&t=${Date.now()}`;

  const response = await fetch(url, {
    method: 'GET',
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error('No se pudo cargar el registro de ventas.');
  }

  const data = await response.json();
  if (!data || !data.ok) {
    if (data?.error === 'UNAUTHORIZED') {
      throw new Error('PIN incorrecto.');
    }
    throw new Error(
      data?.message ||
        'Asegúrate de haber actualizado Code.gs en Apps Script (Nueva versión).'
    );
  }

  const sales: SaleRecord[] = Array.isArray(data.sales)
    ? data.sales.map((s: Record<string, unknown>) => {
        const paymentStatus = String(
          s.paymentStatus || 'Pendiente de verificar'
        ).trim();
        const delivered = parseDeliveredCheckbox(s.delivered);

        return {
          timestamp: String(s.timestamp || '').trim(),
          orderId: String(s.orderId || '').trim(),
          customerName: String(s.customerName || '').trim(),
          customerPhone: String(s.customerPhone || '').trim(),
          bacAccountUsed: String(s.bacAccountUsed || '').trim(),
          itemIds: String(s.itemIds || '').trim(),
          itemsSummary: String(s.itemsSummary || '').trim(),
          total: Number(s.total) || 0,
          receiptUrl: String(s.receiptUrl || '').trim(),
          paymentStatus,
          delivered,
          deliveryLocation: String(s.deliveryLocation || '').trim(),
          deliveryNotes: String(s.deliveryNotes || '').trim(),
        };
      })
    : [];

  return { sales, isDemo: false };
}

export async function updateSale(
  payload: SaleUpdateSubmission
): Promise<SaleUpdateResponse> {
  if (!APPS_SCRIPT_URL) {
    await new Promise((r) => setTimeout(r, 300));
    if (payload.pin.trim() !== '18026') {
      return { ok: false, error: 'UNAUTHORIZED', message: 'PIN incorrecto.' };
    }
    return {
      ok: true,
      sale: {
        timestamp: '',
        orderId: payload.orderId,
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        bacAccountUsed: payload.bacAccountUsed,
        itemIds: payload.itemIds,
        itemsSummary: payload.itemsSummary,
        total: payload.total,
        receiptUrl: payload.receiptUrl,
        paymentStatus: payload.paymentStatus,
        delivered: payload.delivered,
        deliveryLocation: payload.deliveryLocation,
        deliveryNotes: payload.deliveryNotes,
      },
    };
  }

  const response = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'update_sale',
      ...payload,
    }),
  });

  if (!response.ok) {
    throw new Error('No se pudo actualizar la venta. Intenta de nuevo.');
  }

  const data = (await response.json()) as SaleUpdateResponse;
  if (!data.ok && data.error === 'INVALID_REQUEST') {
    return {
      ...data,
      message:
        data.message ||
        'Asegúrate de haber actualizado Code.gs en Apps Script y publicado una nueva versión.',
    };
  }
  if (data.ok && data.sale) {
    return {
      ...data,
      sale: {
        ...data.sale,
        delivered: parseDeliveredCheckbox(data.sale.delivered),
      },
    };
  }
  return data;
}

export async function uploadNewProduct(
  payload: NewProductSubmission
): Promise<NewProductResponse> {
  if (!APPS_SCRIPT_URL) {
    await new Promise((r) => setTimeout(r, 900));
    if (payload.pin.trim() !== '18026') {
      return { ok: false, error: 'UNAUTHORIZED', message: 'PIN incorrecto.' };
    }
    return {
      ok: true,
      id: `BN-DEMO-${Math.floor(100 + Math.random() * 900)}`,
      photosCount: payload.photos.length,
    };
  }

  const response = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'add_product',
      ...payload,
    }),
  });

  if (!response.ok) {
    throw new Error('No se pudo subir el artículo. Intenta de nuevo.');
  }

  const data = (await response.json()) as NewProductResponse;
  return data;
}
