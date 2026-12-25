import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Tag } from 'lucide-react';

interface CategoryBarProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  controls?: ReactNode;
}

export function CategoryBar({
  categories,
  selectedCategory,
  onSelectCategory,
  controls,
}: CategoryBarProps) {
  const [showAllMobile, setShowAllMobile] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const realCategoriesCount = Math.max(0, categories.length - 1);
  const showExpandToggle = categories.length > 4;

  const updateScrollIndicators = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    if (showAllMobile) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }

    const el = scrollContainerRef.current;
    if (!el) return;

    updateScrollIndicators();

    el.addEventListener('scroll', updateScrollIndicators, { passive: true });
    window.addEventListener('resize', updateScrollIndicators);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateScrollIndicators);
      observer.observe(el);
    }

    return () => {
      el.removeEventListener('scroll', updateScrollIndicators);
      window.removeEventListener('resize', updateScrollIndicators);
      observer?.disconnect();
    };
  }, [categories, showAllMobile, updateScrollIndicators]);

  const handleScrollBy = (offset: number) => {
    scrollContainerRef.current?.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const handleSelect = (cat: string) => {
    onSelectCategory(cat);
    if (!showAllMobile) {
      const chip = chipRefs.current[cat];
      if (chip) {
        chip.scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
          block: 'nearest',
        });
      }
    }
  };

  const renderChip = (cat: string) => {
    const active = selectedCategory === cat;
    return (
      <button
        key={cat}
        ref={(node) => {
          chipRefs.current[cat] = node;
        }}
        type="button"
        onClick={() => handleSelect(cat)}
        className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
          active
            ? 'bg-[#FFF3A9] text-[#071A2F] shadow-xs ring-2 ring-[#FFF3A9]/40'
            : 'border border-[#FFF3A9]/30 bg-white/15 text-[#ECEAD9] backdrop-blur-xs hover:bg-white/25'
        }`}
      >
        {cat}
      </button>
    );
  };

  return (
    <div className="space-y-3">
      {/* Fila superior: etiqueta Categorías + toggle móvil + controles (ordenar/actualizar) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFF3A9]">
            <Tag className="h-3.5 w-3.5" />
            <span>Categorías</span>
            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-[#ECEAD9]">
              {realCategoriesCount}
            </span>
          </span>

          {showExpandToggle && (
            <button
              type="button"
              onClick={() => setShowAllMobile((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-full border border-[#FFF3A9]/35 bg-[#071A2F]/45 px-2.5 py-1 text-[11px] font-semibold text-[#FFF3A9] transition hover:bg-[#071A2F]/70 md:hidden cursor-pointer"
            >
              <span>{showAllMobile ? 'Contraer' : 'Ver todas'}</span>
              {showAllMobile ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>

        {controls && (
          <div className="flex items-center gap-2">{controls}</div>
        )}
      </div>

      {/* Escritorio: todas las categorías visibles con flex-wrap (sin recorte) */}
      <div className="hidden md:flex md:flex-wrap md:items-center md:gap-2">
        {categories.map((cat) => renderChip(cat))}
      </div>

      {/* Móvil: expandidas con wrap o carrusel horizontal con gradientes y flechas */}
      <div className="md:hidden">
        {showAllMobile ? (
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => renderChip(cat))}
          </div>
        ) : (
          <div className="relative">
            <div
              ref={scrollContainerRef}
              className="no-scrollbar flex items-center gap-2 overflow-x-auto scroll-smooth py-0.5"
            >
              {categories.map((cat) => renderChip(cat))}
            </div>

            {canScrollLeft && (
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center bg-gradient-to-r from-[#2D6A4A] via-[#2D6A4A]/90 to-transparent pr-5">
                <button
                  type="button"
                  onClick={() => handleScrollBy(-180)}
                  aria-label="Ver categorías anteriores"
                  className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-[#FFF3A9]/50 bg-[#071A2F] text-[#FFF3A9] shadow-md transition active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
            )}

            {canScrollRight && (
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center bg-gradient-to-l from-[#2D6A4A] via-[#2D6A4A]/90 to-transparent pl-5">
                <button
                  type="button"
                  onClick={() => handleScrollBy(180)}
                  aria-label="Ver más categorías"
                  className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-[#FFF3A9]/50 bg-[#071A2F] text-[#FFF3A9] shadow-md transition active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
