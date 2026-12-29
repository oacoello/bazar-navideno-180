import { Check, Images, Plus } from 'lucide-react';
import { Product } from '../types';
import { formatLempiras, getOriginalPrice } from '../utils/format';
import { SmartImage } from './SmartImage';

interface ProductCardProps {
  product: Product;
  inCart: boolean;
  onOpen: (product: Product) => void;
  onToggleCart: (product: Product) => void;
  isClosed?: boolean;
}

export function ProductCard({
  product,
  inCart,
  onOpen,
  onToggleCart,
  isClosed = false,
}: ProductCardProps) {
  const isAvailable = product.status === 'Disponible';
  const coverPhoto = product.photos[0] || '';
  const photoCount = product.photos.length;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#071A2F]/10 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
      {/* Imagen principal */}
      <button
        type="button"
        onClick={() => onOpen(product)}
        className="relative aspect-[3/4] w-full overflow-hidden bg-[#ECEAD9] text-left focus:outline-none cursor-pointer"
      >
        <SmartImage
          src={coverPhoto}
          alt={product.name}
          className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
            !isAvailable ? 'opacity-60 grayscale-[35%]' : ''
          }`}
        />

        {/* Badge de múltiples fotos */}
        {photoCount > 1 && (
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#071A2F]/80 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
            <Images className="h-3 w-3 text-[#76AFDD]" />
            {photoCount} fotos
          </span>
        )}

        {/* Badge de estado */}
        {isAvailable ? (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-[#ECEAD9]/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#071A2F] shadow-xs">
            Pieza única
          </span>
        ) : (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-[#D90D0D] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
            {product.status === 'Reservado' ? 'Reservado' : 'Agotado'}
          </span>
        )}
      </button>

      {/* Información */}
      <div className="flex flex-1 flex-col p-4">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2D6A4A]">
          {product.category}
        </span>

        <button
          type="button"
          onClick={() => onOpen(product)}
          className="mt-1 text-left font-semibold text-[#071A2F] line-clamp-2 hover:text-[#2D6A4A] cursor-pointer"
        >
          {product.name}
        </button>

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div className="leading-tight">
            <span className="block text-xs font-medium text-[#071A2F]/45 line-through">
              {formatLempiras(getOriginalPrice(product.price))}
            </span>
            <span className="block text-lg font-bold text-[#D90D0D]">
              {formatLempiras(product.price)}
            </span>
          </div>

          {isClosed ? (
            <span className="text-xs font-medium text-[#071A2F]/50">
              Bazar cerrado
            </span>
          ) : isAvailable ? (
            <button
              type="button"
              onClick={() => onToggleCart(product)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition active:scale-[0.97] cursor-pointer ${
                inCart
                  ? 'bg-[#071A2F] text-[#ECEAD9]'
                  : 'bg-[#2D6A4A] text-white hover:bg-[#2D6A4A]/90'
              }`}
            >
              {inCart ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  En carrito
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  Añadir
                </>
              )}
            </button>
          ) : (
            <span className="text-xs font-medium text-[#071A2F]/45">
              No disponible
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
