import { CSSProperties, useMemo } from 'react';

interface SnowDot {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  opacity: number;
  isBlueTint: boolean;
}

interface SnowCrystal {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  opacity: number;
  tint: 'white' | 'gold' | 'blue';
}

export function Snowfall() {
  const dots = useMemo<SnowDot[]>(() => {
    return Array.from({ length: 28 }, (_, i) => {
      const leftPct = ((i * 31 + 5) % 98) + 1;
      const size = 4 + ((i * 3) % 5);
      const durationSec = 9 + ((i * 4) % 9);
      const delaySec = -((i * 1.9) % 12);
      const driftPx = (i % 2 === 0 ? 1 : -1) * (12 + ((i * 7) % 22));
      const opacity = 0.45 + ((i % 4) * 0.12);

      return {
        id: i,
        left: `${leftPct}%`,
        size,
        duration: `${durationSec}s`,
        delay: `${delaySec}s`,
        drift: `${driftPx}px`,
        opacity,
        isBlueTint: i % 3 === 0,
      };
    });
  }, []);

  const crystals = useMemo<SnowCrystal[]>(() => {
    const tints: Array<'white' | 'gold' | 'blue'> = ['white', 'white', 'blue', 'gold'];
    return Array.from({ length: 18 }, (_, i) => {
      const leftPct = ((i * 37 + 11) % 96) + 2;
      const size = 14 + ((i * 5) % 14);
      const durationSec = 11 + ((i * 3) % 10);
      const delaySec = -((i * 2.3) % 14);
      const driftPx = (i % 2 === 0 ? 1 : -1) * (18 + ((i * 9) % 28));
      const opacity = 0.5 + ((i % 3) * 0.16);

      return {
        id: i,
        left: `${leftPct}%`,
        size,
        duration: `${durationSec}s`,
        delay: `${delaySec}s`,
        drift: `${driftPx}px`,
        opacity,
        tint: tints[i % tints.length],
      };
    });
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
    >
      {dots.map((flake) => {
        const style: CSSProperties & {
          '--snow-drift': string;
          '--snow-opacity': number;
        } = {
          left: flake.left,
          top: 0,
          width: `${flake.size}px`,
          height: `${flake.size}px`,
          animationDuration: flake.duration,
          animationDelay: flake.delay,
          '--snow-drift': flake.drift,
          '--snow-opacity': flake.opacity,
        };

        return (
          <span
            key={`dot-${flake.id}`}
            style={style}
            className={`snowflake absolute rounded-full ${
              flake.isBlueTint
                ? 'bg-[#76AFDD]/80 shadow-[0_0_6px_rgba(118,175,221,0.55)]'
                : 'bg-white/90 shadow-[0_0_6px_rgba(255,255,255,0.85)]'
            }`}
          />
        );
      })}

      {crystals.map((crystal) => {
        const style: CSSProperties & {
          '--snow-drift': string;
          '--snow-opacity': number;
        } = {
          left: crystal.left,
          top: 0,
          width: `${crystal.size}px`,
          height: `${crystal.size}px`,
          animationDuration: crystal.duration,
          animationDelay: crystal.delay,
          '--snow-drift': crystal.drift,
          '--snow-opacity': crystal.opacity,
        };

        const colorClass =
          crystal.tint === 'gold'
            ? 'text-[#FFF3A9]/80'
            : crystal.tint === 'blue'
              ? 'text-[#76AFDD]/85'
              : 'text-white/85';

        return (
          <svg
            key={`crystal-${crystal.id}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            style={style}
            className={`snowflake-svg absolute ${colorClass}`}
          >
            <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
            <path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M4.5 9.5L7 12l-2.5 2.5M19.5 9.5L17 12l2.5 2.5" />
          </svg>
        );
      })}
    </div>
  );
}
