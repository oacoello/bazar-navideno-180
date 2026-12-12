import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface HeroProps {
  availableCount: number;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function getDeadline(): number {
  const year = new Date().getFullYear();
  return new Date(`${year}-12-23T21:00:00-06:00`).getTime();
}

function calculateTimeLeft(): TimeLeft {
  const diff = getDeadline() - Date.now();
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

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function Hero({ availableCount }: HeroProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() =>
    calculateTimeLeft()
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
      <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-[#FFF3A9]/35 bg-[#ECEAD9]/95 px-6 py-6 shadow-md backdrop-blur-xs lg:flex-row lg:px-8">
        {/* Instrucciones simplificadas */}
        <div className="text-center lg:max-w-md lg:text-left">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#2D6A4A]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#2D6A4A]">
            <span className="h-2 w-2 rounded-full bg-[#D90D0D]" />
            {availableCount}{' '}
            {availableCount === 1 ? 'pieza disponible' : 'piezas disponibles'}
          </div>
          <p className="text-base font-semibold leading-relaxed text-[#071A2F] sm:text-lg">
            Elige el artículo, transfiere a cuenta{' '}
            <span className="font-bold text-[#2D6A4A]">BAC</span>, sube captura
            y pon tus datos para entrega.
          </p>
        </div>

        {/* Cuenta regresiva grande al 23 de diciembre 9:00 PM */}
        <div className="flex shrink-0 flex-col items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D90D0D] sm:text-sm">
            <Clock className="h-4 w-4" />
            <span>Cierra el 23 de diciembre · 9:00 PM</span>
          </div>

          {timeLeft.expired ? (
            <span className="rounded-full bg-[#D90D0D] px-5 py-2 text-sm font-bold text-white">
              El bazar ha cerrado
            </span>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              {[
                { label: 'Días', value: pad2(timeLeft.days) },
                { label: 'Horas', value: pad2(timeLeft.hours) },
                { label: 'Min', value: pad2(timeLeft.minutes) },
                { label: 'Seg', value: pad2(timeLeft.seconds) },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="flex min-w-[66px] flex-col items-center rounded-2xl border border-[#FFF3A9]/25 bg-[#071A2F] px-3 py-2.5 text-white shadow-sm sm:min-w-[82px] sm:px-4 sm:py-3"
                >
                  <span className="text-2xl font-extrabold leading-none tabular-nums text-[#FFF3A9] sm:text-4xl">
                    {unit.value}
                  </span>
                  <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#76AFDD] sm:text-xs">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
