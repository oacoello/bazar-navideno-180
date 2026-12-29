import { useState } from 'react';
import { Search, Share2, ShoppingBag, Sparkles, X } from 'lucide-react';
import { STORE_NAME } from '../config';

interface HeaderProps {
  cartCount: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchFocusChange?: (focused: boolean) => void;
  onOpenCart: () => void;
  onOpenShare: () => void;
  isClosed?: boolean;
}

export function Header({
  cartCount,
  searchQuery,
  onSearchChange,
  onSearchFocusChange,
  onOpenCart,
  onOpenShare,
  isClosed = false,
}: HeaderProps) {
  const [logoError, setLogoError] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-[#FFF3A9]/20 bg-[#2D6A4A]/95 backdrop-blur-md">
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3 sm:px-6">
        {/* Izquierda: Compartir en móvil / Buscador en tablet y desktop */}
        <div className="flex items-center">
          {!isClosed && (
            <>
              <button
                type="button"
                onClick={onOpenShare}
                aria-label="Compartir página"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#FFF3A9]/35 bg-white/15 px-2.5 py-2 text-xs font-semibold text-[#FFF3A9] backdrop-blur-xs transition hover:bg-[#FFF3A9] hover:text-[#071A2F] active:scale-[0.98] sm:px-3.5 sm:py-2.5 sm:text-sm md:hidden cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span>Compartir</span>
              </button>

              <div className="relative hidden w-full max-w-xs md:block">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#071A2F]/50" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onFocus={() => onSearchFocusChange?.(true)}
                  onBlur={() => onSearchFocusChange?.(false)}
                  placeholder="Buscar artículos..."
                  className="w-full rounded-full border border-[#FFF3A9]/35 bg-[#ECEAD9] py-2 pl-10 pr-9 text-sm text-[#071A2F] placeholder:text-[#071A2F]/50 focus:border-[#FFF3A9] focus:outline-none focus:ring-2 focus:ring-[#FFF3A9]/35"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#071A2F]/50 hover:text-[#071A2F]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* Centro: Logo grande centrado en #FFF3A9 sobre fondo verde */}
        <a
          href="#"
          aria-label={STORE_NAME}
          className="flex items-center justify-center focus:outline-none"
        >
          {!logoError ? (
            <img
              src="/logo.png"
              alt={STORE_NAME}
              onError={() => setLogoError(true)}
              className="h-16 w-auto max-w-[220px] object-contain sm:h-24 sm:max-w-[300px]"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF3A9] text-[#071A2F] shadow-xs">
              <Sparkles className="h-7 w-7" strokeWidth={1.8} />
            </div>
          )}
        </a>

        {/* Derecha: Compartir en tablet/desktop + Carrito */}
        <div className="flex items-center justify-end gap-2.5">
          {!isClosed && (
            <>
              <button
                type="button"
                onClick={onOpenShare}
                aria-label="Compartir página"
                className="hidden shrink-0 items-center gap-2 rounded-full border border-[#FFF3A9]/35 bg-white/15 px-3.5 py-2.5 text-sm font-semibold text-[#FFF3A9] backdrop-blur-xs transition hover:bg-[#FFF3A9] hover:text-[#071A2F] active:scale-[0.98] md:inline-flex cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
                <span>Compartir</span>
              </button>

              <button
                type="button"
                onClick={onOpenCart}
                aria-label="Abrir carrito"
                className="relative inline-flex items-center gap-1.5 rounded-full bg-[#FFF3A9] px-2.5 py-2 text-xs font-bold text-[#071A2F] shadow-xs transition hover:bg-[#ECEAD9] active:scale-[0.98] sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm cursor-pointer"
              >
                <ShoppingBag className="h-3.5 w-3.5 text-[#2D6A4A] sm:h-4 sm:w-4" />
                <span>Carrito</span>
                {cartCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D90D0D] px-1.5 text-xs font-bold text-white">
                    {cartCount}
                  </span>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Buscador móvil */}
      {!isClosed && (
        <div className="border-t border-[#FFF3A9]/15 px-4 py-2.5 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#071A2F]/50" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onFocus={() => onSearchFocusChange?.(true)}
              onBlur={() => onSearchFocusChange?.(false)}
              placeholder="Buscar artículos del bazar..."
              className="w-full rounded-full border border-[#FFF3A9]/35 bg-[#ECEAD9] py-2 pl-10 pr-9 text-sm text-[#071A2F] placeholder:text-[#071A2F]/50 focus:border-[#FFF3A9] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#071A2F]/50"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
