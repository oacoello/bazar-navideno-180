import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { Product } from '../types';
import { formatLempiras, getOriginalPrice } from '../utils/format';
import { SmartImage } from './SmartImage';

interface ProductModalProps {
  product: Product | null;
  inCart: boolean;
  onClose: () => void;
  onToggleCart: (product: Product) => void;
  isClosed?: boolean;
}

export function ProductModal({
  product,
  inCart,
  onClose,
  onToggleCart,
  isClosed = false,
}: ProductModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);

  const scrollToSlide = useCallback((index: number, smooth = true) => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollTo({
      left: index * el.clientWidth,
      behavior: smooth ? 'smooth' : 'auto',
    });
    setActiveIndex(index);
  }, []);

  useEffect(() => {
    setActiveIndex(0);
    if (carouselRef.current) {
      carouselRef.current.scrollLeft = 0;
    }
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;

    const total = product.photos.length;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && total > 1) {
        const nextIdx = (activeIndex + 1) % total;
        scrollToSlide(nextIdx);
      } else if (e.key === 'ArrowLeft' && total > 1) {
        const prevIdx = (activeIndex - 1 + total) % total;
        scrollToSlide(prevIdx);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, activeIndex, onClose, scrollToSlide]);

  if (!product) return null;

  const photos = product.photos.length > 0 ? product.photos : [''];
  const isAvailable = product.status === 'Disponible';

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || el.clientWidth === 0) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    if (index !== activeIndex && index >= 0 && index < photos.length) {
      setActiveIndex(index);
    }
  };

  const handlePrev = () => {
    const prevIdx = (activeIndex - 1 + photos.length) % photos.length;
    scrollToSlide(prevIdx);
  };

  const handleNext = () => {
    const nextIdx = (activeIndex + 1) % photos.length;
    scrollToSlide(nextIdx);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071A2F]/65 p-3 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-y-auto overscroll-contain rounded-3xl bg-[#ECEAD9] shadow-2xl md:grid md:grid-cols-2 md:overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Botón cerrar */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar detalle"
          className="absolute right-3.5 top-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#071A2F] shadow-sm transition hover:bg-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Carrusel de fotos estilo Instagram (deslizable en móvil y con flechas) */}
        <div className="flex shrink-0 flex-col bg-white p-4 sm:p-5">
          <div className="relative mx-auto w-full overflow-hidden rounded-2xl bg-[#ECEAD9]">
            <div
              ref={carouselRef}
              onScroll={handleCarouselScroll}
              className="no-scrollbar flex w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth"
            >
              {photos.map((photo, idx) => (
                <div
                  key={`${photo}-${idx}`}
                  className="aspect-[3/4] max-h-[56dvh] w-full shrink-0 snap-center md:max-h-[68vh]"
                >
                  <SmartImage
                    src={photo}
                    alt={`${product.name} - foto ${idx + 1}`}
                    className="h-full w-full object-contain"
                  />
                </div>
              ))}
            </div>

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Foto anterior"
                  className="absolute left-2.5 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#071A2F]/75 text-white transition hover:bg-[#071A2F] sm:flex cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Siguiente foto"
                  className="absolute right-2.5 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#071A2F]/75 text-white transition hover:bg-[#071A2F] sm:flex cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>

                {/* Contador arriba a la izquierda */}
                <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#071A2F]/80 px-2.5 py-1 text-[11px] font-semibold text-white">
                  {activeIndex + 1} / {photos.length}
                </div>

                {/* Puntos estilo Instagram */}
                <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#071A2F]/55 px-2.5 py-1.5 backdrop-blur-xs">
                  {photos.map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === activeIndex
                          ? 'w-4 bg-[#FFF3A9]'
                          : 'w-1.5 bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Miniaturas */}
          {photos.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {photos.map((photo, idx) => (
                <button
                  key={`${photo}-thumb-${idx}`}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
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
        <div className="flex flex-col p-6 sm:p-8 md:overflow-y-auto md:overscroll-contain">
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

          <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
            <span className="text-3xl font-bold text-[#D90D0D]">
              {formatLempiras(product.price)}
            </span>
            <span className="text-lg font-medium text-[#071A2F]/45 line-through">
              {formatLempiras(getOriginalPrice(product.price))}
            </span>
            <span className="rounded-full bg-[#D90D0D]/12 px-2.5 py-0.5 text-xs font-bold text-[#D90D0D]">
              Rebaja
            </span>
          </div>

          <div className="mt-5 border-t border-[#071A2F]/10 pt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#071A2F]/60">
              Descripción
            </h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#071A2F]/85 sm:text-base">
              {product.description || 'Artículo único de nuestro bazar navideño.'}
            </p>
          </div>

          <div className="mt-auto pt-8">
            {isClosed ? (
              <div className="rounded-2xl border border-[#071A2F]/15 bg-white/80 px-4 py-3.5 text-center text-sm font-semibold text-[#071A2F]/75">
                El bazar ha finalizado · Carrito desactivado
              </div>
            ) : isAvailable ? (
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

            {!isClosed && (
              <p className="mt-3 text-center text-xs text-[#071A2F]/60">
                Al finalizar tu compra podrás pagar en efectivo, transferencia BAC
                o ambos.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
