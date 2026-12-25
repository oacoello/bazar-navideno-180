import { ArrowRight, Gift, ShoppingBag, Trash2, X } from 'lucide-react';
import { Product } from '../types';
import { formatLempiras, getOriginalPrice } from '../utils/format';
import { calculateCartTotals } from '../utils/wheelDiscount';
import { SmartImage } from './SmartImage';

interface CartDrawerProps {
  isOpen: boolean;
  items: Product[];
  discountPercent?: number;
  onClose: () => void;
  onRemoveItem: (productId: string) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  discountPercent = 0,
  onClose,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  const { discountAmount, finalTotal } = calculateCartTotals(
    subtotal,
    discountPercent
  );

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#071A2F]/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col bg-[#ECEAD9] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-[#071A2F]/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#2D6A4A]" />
            <h2 className="font-display text-lg font-bold text-[#071A2F]">
              Tu Carrito ({items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar carrito"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#071A2F]/70 hover:bg-[#071A2F]/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Lista de artículos */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#6D9F7E]/25 text-[#2D6A4A]">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="mt-4 font-semibold text-[#071A2F]">
                Tu carrito está vacío
              </p>
              <p className="mt-1 max-w-xs text-sm text-[#071A2F]/65">
                Explora el catálogo y añade las piezas únicas que más te
                gusten.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3.5 rounded-2xl border border-[#071A2F]/10 bg-white p-3 shadow-xs"
                >
                  <div className="h-20 w-15 shrink-0 overflow-hidden rounded-xl bg-[#ECEAD9]">
                    <SmartImage
                      src={item.photos[0] || ''}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#071A2F]">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#071A2F]/55">
                      {item.category} · Pieza única
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-sm font-bold text-[#D90D0D]">
                        {formatLempiras(item.price)}
                      </span>
                      <span className="text-xs text-[#071A2F]/45 line-through">
                        {formatLempiras(getOriginalPrice(item.price))}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Quitar ${item.name}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#071A2F]/45 transition hover:bg-[#D90D0D]/10 hover:text-[#D90D0D] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Pie del carrito */}
        {items.length > 0 && (
          <div className="border-t border-[#071A2F]/10 bg-white p-5">
            {discountPercent > 0 && (
              <div className="mb-3 space-y-1.5 border-b border-[#071A2F]/10 pb-3 text-sm">
                <div className="flex items-center justify-between text-[#071A2F]/70">
                  <span>Subtotal</span>
                  <span>{formatLempiras(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between font-semibold text-[#2D6A4A]">
                  <span className="inline-flex items-center gap-1.5">
                    <Gift className="h-4 w-4" />
                    Descuento ruleta (-{discountPercent}%)
                  </span>
                  <span>-{formatLempiras(discountAmount)}</span>
                </div>
              </div>
            )}
            <div className="flex items-center justify-between text-base">
              <span className="font-medium text-[#071A2F]/75">Total a pagar</span>
              <span className="text-2xl font-bold text-[#071A2F]">
                {formatLempiras(finalTotal)}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#071A2F]/60">
              Las piezas se reservan automáticamente al confirmar tu pedido.
            </p>
            <button
              type="button"
              onClick={onCheckout}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#D90D0D] px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-[#D90D0D]/90 active:scale-[0.99] cursor-pointer"
            >
              <span>Pagar</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
