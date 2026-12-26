import { SaleRecord } from '../types';
import { formatLempiras } from './format';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export function getPaymentBadge(sale: SaleRecord): {
  label: string;
  isCash: boolean;
  isMixed: boolean;
} {
  const acc = sale.bacAccountUsed.toLowerCase();
  if (acc.includes('efectivo') && !acc.includes('mixto')) {
    return { label: 'COBRAR EN EFECTIVO', isCash: true, isMixed: false };
  }
  if (acc.includes('mixto')) {
    return { label: 'PAGO MIXTO (TRANSF. + EFECTIVO)', isCash: false, isMixed: true };
  }
  return { label: 'TRANSFERENCIA BAC', isCash: false, isMixed: false };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function downloadTicketPng(sale: SaleRecord): void {
  const width = 720;
  const padX = 48;
  const contentWidth = width - padX * 2;
  const badge = getPaymentBadge(sale);

  const items = sale.itemsSummary
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  // Canvas temporal para medir texto envuelto
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) return;

  mctx.font = '600 22px "Plus Jakarta Sans", Arial, sans-serif';
  const wrappedItems: string[][] = items.map((item) =>
    wrapText(mctx, `• ${item}`, contentWidth - 20)
  );
  const totalItemLines = wrappedItems.reduce((sum, arr) => sum + arr.length, 0);

  mctx.font = '500 18px "Plus Jakarta Sans", Arial, sans-serif';
  const wrappedAccount = wrapText(mctx, sale.bacAccountUsed, contentWidth - 28);
  const wrappedIds = wrapText(mctx, `IDs: ${sale.itemIds}`, contentWidth);

  const deliveryLines: string[] = [];
  if (sale.deliveryLocation.trim()) {
    deliveryLines.push(
      ...wrapText(mctx, `Lugar: ${sale.deliveryLocation.trim()}`, contentWidth - 28)
    );
  }
  if (sale.deliveryNotes.trim()) {
    deliveryLines.push(
      ...wrapText(mctx, `Notas: ${sale.deliveryNotes.trim()}`, contentWidth - 28)
    );
  }
  const deliveryBoxH =
    deliveryLines.length > 0 ? 44 + deliveryLines.length * 24 + 16 : 0;

  const height =
    430 +
    wrappedAccount.length * 24 +
    deliveryBoxH +
    wrappedIds.length * 24 +
    totalItemLines * 32 +
    items.length * 10 +
    120;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Fondo blanco limpio para imprimir en cualquier impresora
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Borde punteado de etiqueta para recortar
  ctx.strokeStyle = '#071A2F';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(18, 18, width - 36, height - 36);
  ctx.setLineDash([]);

  let y = 76;

  // Cabecera
  ctx.fillStyle = '#071A2F';
  ctx.textAlign = 'center';
  ctx.font = '800 32px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('180° BAZAR NAVIDEÑO', width / 2, y);
  y += 32;

  ctx.fillStyle = '#2D6A4A';
  ctx.font = '700 22px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(`PEDIDO: ${sale.orderId}`, width / 2, y);
  y += 26;

  ctx.fillStyle = '#4B5563';
  ctx.font = '500 17px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(sale.timestamp || '', width / 2, y);
  y += 26;

  // Banner de método / estado de pago
  const bannerHeight = 70;
  ctx.fillStyle = badge.isCash
    ? '#D90D0D'
    : badge.isMixed
      ? '#071A2F'
      : '#2D6A4A';
  drawRoundedRect(ctx, padX, y, contentWidth, bannerHeight, 14);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 24px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(badge.label, width / 2, y + 32);

  ctx.fillStyle = '#FFF3A9';
  ctx.font = '600 16px "Plus Jakarta Sans", Arial, sans-serif';
  const statusLine = sale.delivered
    ? `Estado: ${sale.paymentStatus} · ENTREGADO`
    : `Estado: ${sale.paymentStatus}`;
  ctx.fillText(statusLine, width / 2, y + 56);
  y += bannerHeight + 34;

  // Datos del cliente
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6B7280';
  ctx.font = '700 15px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('CLIENTE', padX, y);
  y += 32;

  ctx.fillStyle = '#071A2F';
  ctx.font = '800 30px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(sale.customerName, padX, y);
  y += 32;

  ctx.fillStyle = '#1F2937';
  ctx.font = '600 22px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(`WhatsApp / Tel: ${sale.customerPhone}`, padX, y);
  y += 30;

  // Cuenta / detalle de pago
  ctx.fillStyle = '#F3F4F6';
  const accBoxH = 18 + wrappedAccount.length * 24;
  drawRoundedRect(ctx, padX, y, contentWidth, accBoxH, 10);
  ctx.fill();

  ctx.fillStyle = '#374151';
  ctx.font = '500 18px "Plus Jakarta Sans", Arial, sans-serif';
  wrappedAccount.forEach((line, idx) => {
    ctx.fillText(line, padX + 14, y + 26 + idx * 24);
  });
  y += accBoxH + 16;

  // Bloque de información de entrega (si existe)
  if (deliveryLines.length > 0) {
    const dBoxH = 44 + deliveryLines.length * 24;
    ctx.fillStyle = '#ECFDF5';
    drawRoundedRect(ctx, padX, y, contentWidth, dBoxH, 10);
    ctx.fill();

    ctx.fillStyle = '#2D6A4A';
    ctx.font = '700 14px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('ENTREGA', padX + 14, y + 24);

    ctx.fillStyle = '#071A2F';
    ctx.font = '600 18px "Plus Jakarta Sans", Arial, sans-serif';
    deliveryLines.forEach((line, idx) => {
      ctx.fillText(line, padX + 14, y + 50 + idx * 24);
    });
    y += dBoxH + 16;
  } else {
    y += 12;
  }

  // Línea separadora
  ctx.strokeStyle = '#D1D5DB';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(width - padX, y);
  ctx.stroke();
  y += 30;

  // Artículos
  ctx.fillStyle = '#6B7280';
  ctx.font = '700 15px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(`ARTÍCULOS (${items.length})`, padX, y);
  y += 30;

  ctx.fillStyle = '#071A2F';
  ctx.font = '600 22px "Plus Jakarta Sans", Arial, sans-serif';
  wrappedItems.forEach((lines) => {
    lines.forEach((line) => {
      ctx.fillText(line, padX + 8, y);
      y += 32;
    });
    y += 10;
  });

  // IDs de artículos
  ctx.fillStyle = '#4B5563';
  ctx.font = '500 18px "Plus Jakarta Sans", Arial, sans-serif';
  wrappedIds.forEach((line) => {
    ctx.fillText(line, padX, y);
    y += 24;
  });
  y += 16;

  // Línea separadora
  ctx.strokeStyle = '#071A2F';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(width - padX, y);
  ctx.stroke();
  y += 46;

  // Total
  ctx.fillStyle = '#071A2F';
  ctx.font = '700 26px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TOTAL', padX, y);

  ctx.textAlign = 'right';
  ctx.font = '900 38px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillStyle = badge.isCash ? '#D90D0D' : '#071A2F';
  ctx.fillText(formatLempiras(sale.total), width - padX, y);
  y += 56;

  // Pie de ticket
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2D6A4A';
  ctx.font = '700 18px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(
    '¡Gracias por apoyar el transporte al Campamento 180!',
    width / 2,
    y
  );
  y += 26;

  ctx.fillStyle = '#6B7280';
  ctx.font = '600 16px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('Instagram: @180comayagua', width / 2, y);

  // Descargar como PNG
  const link = document.createElement('a');
  link.download = `ticket_${sale.orderId}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
