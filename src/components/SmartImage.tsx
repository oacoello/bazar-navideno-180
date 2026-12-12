import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getFallbackImageUrl, normalizeImageUrl } from '../utils/image';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function SmartImage({ src, alt, className = '' }: SmartImageProps) {
  const normalized = normalizeImageUrl(src);
  const [currentSrc, setCurrentSrc] = useState(normalized);
  const [triedFallback, setTriedFallback] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCurrentSrc(normalizeImageUrl(src));
    setTriedFallback(false);
    setFailed(false);
  }, [src]);

  const handleError = () => {
    if (!triedFallback) {
      const fallback = getFallbackImageUrl(src);
      if (fallback && fallback !== currentSrc) {
        setTriedFallback(true);
        setCurrentSrc(fallback);
        return;
      }
    }
    setFailed(true);
  };

  if (!currentSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#ECEAD9] text-[#071A2F]/40 ${className}`}
      >
        <ImageOff className="h-7 w-7 mb-1.5" strokeWidth={1.5} />
        <span className="text-xs font-medium">Sin imagen</span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading="lazy"
      onError={handleError}
      className={className}
    />
  );
}
