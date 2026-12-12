import { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { Product } from '../types';
import { formatLempiras } from '../utils/format';
import { SmartImage } from './SmartImage';

interface ProductModalProps {
  product: Product | null;
  inCart: boolean;
  onClose: () => void;
  onToggleCart: (product: Product) => void;
}

export function ProductModal({
  product,
  inCart,
  onClose,
  onToggleCart,
}: ProductModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && product.photos.length > 1) {
        setActiveIndex((prev) => (prev + 1) % product.photos.length);
      } else if (e.key === 'ArrowLeft' && product.photos.length > 1) {
        setActiveIndex(
          (prev) => (prev - 1 + product.photos.length) % product.photos.length
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const photos = product.photos.length > 0 ? product.photos : [''];
  const currentPhoto = photos[activeIndex] || photos[0] || '';
  const isAvailable = product.status === 'Disponible';

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % photos.length);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071A2F]/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl bg-[#ECEAD9] shadow-2xl md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Botón cerrar */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar detalle"
          className="absolute right-3.5 top-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#071A2F] shadow-sm transition hover:bg-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Galería de fotos */}
        <div className="flex flex-col bg-white p-4 sm:p-5">
          <div className="relative mx-auto aspect-[3/4] w-full max-h-[68vh] overflow-hidden rounded-2xl bg-[#ECEAD9]">
            <SmartImage
              src={currentPhoto}
              alt={`${product.name} - foto ${activeIndex + 1}`}
              className="h-full w-full object-contain"
            />

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Foto anterior"
                  className="absolute left-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#071A2F]/75 text-white transition hover:bg-[#071A2F] cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Siguiente foto"
                  className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#071A2F]/75 text-white transition hover:bg-[#071A2F] cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-[#071A2F]/80 px-3 py-1 text-xs font-medium text-white">
                  {activeIndex + 1} / {photos.length}
                </div>
              </>
            )}
          </div>

          {/* Miniaturas */}
          {photos.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {photos.map((photo, idx) => (
                <button
                  key={`${photo}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`h-20 w-15 shrink-0 overflow-hidden rounded-xl border-2 transition cursor-pointer ${
                    idx === activeIndex
                      ? 'border-[#2D6A4A] ring-2 ring-[#2D6A4A]/25'
                      : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                >
                  <SmartImage
                    src={photo}
                    alt={`Miniatura ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Detalles del producto */}
        <div className="flex flex-col overflow-y-auto p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#2D6A4A]/12 px-3 py-1 text-xs font-semibold text-[#2D6A4A]">
              {product.category}
            </span>
            {isAvailable ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#6D9F7E]/20 px-3 py-1 text-xs font-semibold text-[#071A2F]">
                <Sparkles className="h-3 w-3 text-[#2D6A4A]" />
                Pieza única disponible
              </span>
            ) : (
              <span className="rounded-full bg-[#D90D0D] px-3 py-1 text-xs font-semibold text-white">
                {product.status}
              </span>
            )}
          </div>

          <h2 className="font-display mt-4 text-2xl font-bold text-[#071A2F] sm:text-3xl">
            {product.name}
          </h2>

          <p className="mt-3 text-3xl font-bold text-[#071A2F]">
            {formatLempiras(product.price)}
          </p>

          <div className="mt-5 border-t border-[#071A2F]/10 pt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#071A2F]/60">
              Descripción
            </h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#071A2F]/85 sm:text-base">
              {product.description || 'Artículo único de nuestro bazar navideño.'}
            </p>
          </div>

          <div className="mt-auto pt-8">
            {isAvailable ? (
              <button
                type="button"
                onClick={() => onToggleCart(product)}
                className={`flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold shadow-sm transition active:scale-[0.99] cursor-pointer ${
                  inCart
                    ? 'bg-[#071A2F] text-[#ECEAD9] hover:bg-[#071A2F]/90'
                    : 'bg-[#2D6A4A] text-white hover:bg-[#2D6A4A]/90'
                }`}
              >
                {inCart ? (
                  <>
                    <Check className="h-5 w-5" />
                    En el carrito (clic para quitar)
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-5 w-5" />
                    Añadir al carrito
                  </>
                )}
              </button>
            ) : (
              <div className="rounded-2xl border border-[#D90D0D]/30 bg-[#D90D0D]/10 px-4 py-3 text-center text-sm font-semibold text-[#D90D0D]">
                Esta pieza única ya fue {product.status.toLowerCase()}.
              </div>
            )}

            <p className="mt-3 text-center text-xs text-[#071A2F]/60">
              Al finalizar tu compra podrás transferir a BAC y subir tu
              comprobante.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
