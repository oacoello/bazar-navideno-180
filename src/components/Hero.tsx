import { useEffect, useState } from 'react';
import { Clock, Gift, Heart } from 'lucide-react';
import { BAZAAR_CLOSING_TIME } from '../config';

interface HeroProps {
  availableCount: number;
  activeDiscountPercent?: number;
  isClosed?: boolean;
  onOpenThankYou?: () => void;
}

export interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

export function calculateTimeLeft(): TimeLeft {
  const diff = BAZAAR_CLOSING_TIME - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    expired: false,
  };
}

export function useOpeningCountdown(): TimeLeft {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() =>
    calculateTimeLeft()
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return timeLeft;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function CountdownTiles({
  timeLeft,
  compact = false,
}: {
  timeLeft: TimeLeft;
  compact?: boolean;
}) {
  if (timeLeft.expired) {
    return (
      <span className="rounded-full bg-[#D90D0D] px-5 py-2 text-sm font-bold text-white">
        El bazar ha cerrado
      </span>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2 sm:gap-3">
      {[
        { label: 'Días', value: pad2(timeLeft.days) },
        { label: 'Horas', value: pad2(timeLeft.hours) },
        { label: 'Min', value: pad2(timeLeft.minutes) },
        { label: 'Seg', value: pad2(timeLeft.seconds) },
      ].map((unit) => (
        <div
          key={unit.label}
          className={`flex flex-col items-center rounded-2xl border border-[#FFF3A9]/25 bg-[#071A2F] text-white shadow-sm ${
            compact
              ? 'min-w-[60px] px-2.5 py-2 sm:min-w-[70px] sm:px-3.5 sm:py-2.5'
              : 'min-w-[66px] px-3 py-2.5 sm:min-w-[82px] sm:px-4 sm:py-3'
          }`}
        >
          <span
            className={`font-extrabold leading-none tabular-nums text-[#FFF3A9] ${
              compact ? 'text-xl sm:text-3xl' : 'text-2xl sm:text-4xl'
            }`}
          >
            {unit.value}
          </span>
          <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#76AFDD] sm:text-xs">
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
}

export function Hero({
  availableCount,
  activeDiscountPercent = 0,
  isClosed = false,
  onOpenThankYou,
}: HeroProps) {
  const timeLeft = useOpeningCountdown();
  const showClosed = isClosed || timeLeft.expired;

  return (
    <section className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
      <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-[#FFF3A9]/35 bg-[#ECEAD9]/95 px-6 py-6 shadow-md backdrop-blur-xs lg:flex-row lg:px-8">
        {/* Instrucciones simplificadas o mensaje de cierre */}
        <div className="text-center lg:max-w-md lg:text-left">
          {showClosed ? (
            <>
              <div className="mb-2 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D90D0D] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FFF3A9]">
                  <Heart className="h-3.5 w-3.5 fill-current" />
                  <span>Bazar finalizado</span>
                </div>
              </div>
              <p className="text-base font-semibold leading-relaxed text-[#071A2F] sm:text-lg">
                El Bazar Navideño ha finalizado · ¡Gracias por tu apoyo! El
                carrito ya se encuentra cerrado.
              </p>
            </>
          ) : (
            <>
              <div className="mb-2 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#2D6A4A]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#2D6A4A]">
                  <span className="h-2 w-2 rounded-full bg-[#D90D0D]" />
                  {availableCount}{' '}
                  {availableCount === 1
                    ? 'pieza disponible'
                    : 'piezas disponibles'}
                </div>
                {activeDiscountPercent > 0 && (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D90D0D] px-3 py-1 text-xs font-bold text-[#FFF3A9] shadow-xs">
                    <Gift className="h-3.5 w-3.5" />
                    <span>{activeDiscountPercent}% OFF activo en tu carrito</span>
                  </div>
                )}
              </div>
              <p className="text-base font-semibold leading-relaxed text-[#071A2F] sm:text-lg">
                Elige lo que más te gusta, elige cómo pagarlo y envía tus datos
                de entrega. Así de fácil.
              </p>
            </>
          )}
        </div>

        {/* Cuenta regresiva grande al cierre del bazar hoy 7:00 PM (Hora Honduras) */}
        <div className="flex shrink-0 flex-col items-center gap-2.5">
          {showClosed ? (
            <>
              <span className="rounded-full bg-[#D90D0D] px-5 py-2 text-sm font-bold text-white">
                El bazar ha cerrado
              </span>
              {onOpenThankYou && (
                <button
                  type="button"
                  onClick={onOpenThankYou}
                  className="inline-flex items-center gap-2 rounded-full bg-[#2D6A4A] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#2D6A4A]/90 active:scale-[0.98] cursor-pointer"
                >
                  <Heart className="h-4 w-4 text-[#FFF3A9]" />
                  <span>Ver aviso de agradecimiento</span>
                </button>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D90D0D] sm:text-sm">
                <Clock className="h-4 w-4" />
                <span>Cierra hoy · 7:00 PM (Hora Honduras)</span>
              </div>

              <CountdownTiles timeLeft={timeLeft} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
