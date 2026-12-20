import { useState } from 'react';
import {
  Check,
  Clock,
  Instagram,
  MessageCircle,
  Share2,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { CountdownTiles, useOpeningCountdown } from './Hero';

interface WelcomeOpeningModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WelcomeOpeningModal({
  isOpen,
  onClose,
}: WelcomeOpeningModalProps) {
  const timeLeft = useOpeningCountdown();

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071A2F]/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl border border-[#FFF3A9]/35 bg-[#ECEAD9] p-6 text-center shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#071A2F] shadow-xs hover:bg-[#071A2F]/5 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2D6A4A] text-[#FFF3A9] shadow-xs">
          <Sparkles className="h-7 w-7" />
        </div>

        <h2 className="font-display mt-4 text-2xl font-bold text-[#071A2F]">
          ¡Muy pronto abrimos!
        </h2>

        <p className="mt-2.5 text-sm leading-relaxed text-[#071A2F]/85 sm:text-base">
          Este domingo aperturamos, mientras tanto, puedes ver algunos
          artículos que tendremos en venta.
        </p>

        <div className="mt-5 rounded-2xl border border-[#071A2F]/10 bg-white/80 p-4">
          <div className="mb-2.5 flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D90D0D]">
            <Clock className="h-4 w-4" />
            <span>Apertura de Bazar en...</span>
          </div>
          <CountdownTiles timeLeft={timeLeft} compact />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-2xl bg-[#2D6A4A] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#2D6A4A]/90 active:scale-[0.99] cursor-pointer"
        >
          Ver catálogo
        </button>
      </div>
    </div>
  );
}

interface CartLockedModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CartLockedModal({ isOpen, onClose }: CartLockedModalProps) {
  const [igCopied, setIgCopied] = useState(false);

  if (!isOpen) return null;

  const pageUrl =
    typeof window !== 'undefined' ? window.location.origin : '';
  const shareText =
    '¡Mira el Bazar Navideño de 180°! Este domingo 20 aperturamos con piezas únicas a beneficio del transporte de los jóvenes hacia el campamento 180.';

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `${shareText} ${pageUrl}`
  )}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    pageUrl
  )}`;

  const handleInstagramShare = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setIgCopied(true);
      setTimeout(() => setIgCopied(false), 3000);
    } catch {
      // Silencioso si el navegador bloquea clipboard
    }
    window.open('https://instagram.com/180comayagua', '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071A2F]/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl border border-[#FFF3A9]/35 bg-[#ECEAD9] p-6 text-center shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#071A2F] shadow-xs hover:bg-[#071A2F]/5 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D90D0D]/15 text-[#D90D0D]">
          <ShoppingBag className="h-7 w-7" />
        </div>

        <h2 className="font-display mt-4 text-2xl font-bold text-[#071A2F]">
          Ventas disponibles hasta el Domingo 20
        </h2>

        <p className="mt-2 text-sm text-[#071A2F]/80">
          Por mientras puedes explorar el catálogo. ¡Comparte la página para que
          más personas la vean!
        </p>

        <div className="mt-5 rounded-2xl border border-[#071A2F]/10 bg-white p-4">
          <div className="mb-3 flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D6A4A]">
            <Share2 className="h-3.5 w-3.5" />
            <span>Comparte la página</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#2D6A4A] px-3 py-3 text-xs font-bold text-white transition hover:bg-[#2D6A4A]/90"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleInstagramShare}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#071A2F] px-3 py-3 text-xs font-bold text-[#FFF3A9] transition hover:bg-[#071A2F]/90 cursor-pointer"
            >
              {igCopied ? (
                <>
                  <Check className="h-4 w-4 shrink-0" />
                  <span>¡Copiado!</span>
                </>
              ) : (
                <>
                  <Instagram className="h-4 w-4 shrink-0" />
                  <span>Instagram</span>
                </>
              )}
            </button>

            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-3 py-3 text-xs font-bold text-white transition hover:bg-[#1877F2]/90"
            >
              <Share2 className="h-4 w-4 shrink-0" />
              <span>Facebook</span>
            </a>
          </div>

          {igCopied && (
            <p className="mt-2.5 text-[11px] font-medium text-[#2D6A4A]">
              Enlace copiado al portapapeles para compartirlo en Instagram.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-2xl border border-[#071A2F]/15 bg-white px-6 py-3 text-sm font-bold text-[#071A2F] transition hover:bg-[#071A2F]/5 cursor-pointer"
        >
          Seguir viendo artículos
        </button>
      </div>
    </div>
  );
}

export function ShareBazaarModal({ isOpen, onClose }: CartLockedModalProps) {
  const [igCopied, setIgCopied] = useState(false);

  if (!isOpen) return null;

  const pageUrl =
    typeof window !== 'undefined' ? window.location.origin : '';
  const shareText =
    '¡Mira el Bazar Navideño de 180°! Piezas únicas a beneficio del transporte de los jóvenes hacia el campamento 180.';

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `${shareText} ${pageUrl}`
  )}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    pageUrl
  )}`;

  const handleInstagramShare = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setIgCopied(true);
      setTimeout(() => setIgCopied(false), 3000);
    } catch {
      // Silencioso si el navegador bloquea clipboard
    }
    window.open(
      'https://instagram.com/180comayagua',
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071A2F]/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl border border-[#FFF3A9]/35 bg-[#ECEAD9] p-6 text-center shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#071A2F] shadow-xs hover:bg-[#071A2F]/5 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2D6A4A] text-[#FFF3A9] shadow-xs">
          <Share2 className="h-7 w-7" />
        </div>

        <h2 className="font-display mt-4 text-2xl font-bold text-[#071A2F]">
          ¡Comparte la página!
        </h2>

        <p className="mt-2 text-sm text-[#071A2F]/80">
          Compártela en tu estado de WhatsApp, story de Instagram o Facebook
          para apoyar el transporte de los jóvenes al campamento 180.
        </p>

        <div className="mt-5 rounded-2xl border border-[#071A2F]/10 bg-white p-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#2D6A4A] px-3 py-3 text-xs font-bold text-white transition hover:bg-[#2D6A4A]/90"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleInstagramShare}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#071A2F] px-3 py-3 text-xs font-bold text-[#FFF3A9] transition hover:bg-[#071A2F]/90 cursor-pointer"
            >
              {igCopied ? (
                <>
                  <Check className="h-4 w-4 shrink-0" />
                  <span>¡Copiado!</span>
                </>
              ) : (
                <>
                  <Instagram className="h-4 w-4 shrink-0" />
                  <span>Instagram</span>
                </>
              )}
            </button>

            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-3 py-3 text-xs font-bold text-white transition hover:bg-[#1877F2]/90"
            >
              <Share2 className="h-4 w-4 shrink-0" />
              <span>Facebook</span>
            </a>
          </div>

          {igCopied && (
            <p className="mt-2.5 text-[11px] font-medium text-[#2D6A4A]">
              Enlace copiado al portapapeles para pegarlo en tu story de
              Instagram.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-2xl border border-[#071A2F]/15 bg-white px-6 py-3 text-sm font-bold text-[#071A2F] transition hover:bg-[#071A2F]/5 cursor-pointer"
        >
          Cerrar
        </button>
      </div>
    </div>
  );
}
