import { useEffect, useRef, useState } from 'react';
import { Gift, RotateCw, Sparkles, X } from 'lucide-react';
import {
  WHEEL_SEGMENTS,
  WheelCacheState,
  WheelSegment,
  pickWeightedSegment,
  saveWheelCache,
} from '../utils/wheelDiscount';

interface DiscountWheelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPrizeLocked: (state: WheelCacheState) => void;
}

const SIZE = 320;
const CENTER = SIZE / 2;
const RADIUS = 148;
const SLICE_COUNT = WHEEL_SEGMENTS.length;
const SLICE_ANGLE = 360 / SLICE_COUNT; // 60°

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(index: number): string {
  const startAngle = index * SLICE_ANGLE;
  const endAngle = startAngle + SLICE_ANGLE;
  const start = polarToCartesian(CENTER, CENTER, RADIUS, startAngle);
  const end = polarToCartesian(CENTER, CENTER, RADIUS, endAngle);
  const largeArc = SLICE_ANGLE > 180 ? 1 : 0;

  return [
    `M ${CENTER} ${CENTER}`,
    `L ${start.x} ${start.y}`,
    `A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x} ${end.y}`,
    'Z',
  ].join(' ');
}

const BULB_COUNT = 12;
const BULB_POSITIONS = Array.from({ length: BULB_COUNT }, (_, idx) => {
  const angle = (360 / BULB_COUNT) * idx;
  return polarToCartesian(CENTER, CENTER, RADIUS + 6, angle);
});

export function DiscountWheelModal({
  isOpen,
  onClose,
  onPrizeLocked,
}: DiscountWheelModalProps) {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [resultSegment, setResultSegment] = useState<WheelSegment | null>(null);
  const [retryMessage, setRetryMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const isLockedOutcome =
    resultSegment !== null && resultSegment.type !== 'retry';

  const handleBackdropClick = () => {
    if (isSpinning) return;
    onClose();
  };

  const handleSpin = () => {
    if (isSpinning || isLockedOutcome) return;

    setRetryMessage(null);
    setResultSegment(null);

    const { segment, index } = pickWeightedSegment();

    // Anti-spam: guardar resultado definitivo antes de terminar la animación
    let lockedState: WheelCacheState | null = null;
    if (segment.type !== 'retry') {
      lockedState = {
        played: true,
        discountPercent: segment.type === 'discount' ? segment.discountPercent : 0,
        outcome: segment.type,
        spunAt: Date.now(),
      };
      saveWheelCache(lockedState);
    }

    const centerAngle = index * SLICE_ANGLE + SLICE_ANGLE / 2;
    const jitter = (Math.random() - 0.5) * 32; // ±16° lejos de los bordes
    const targetMod = (360 - ((centerAngle + jitter) % 360) + 360) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const nextRotation = rotation + 5 * 360 + delta;

    setIsSpinning(true);
    setRotation(nextRotation);

    timerRef.current = window.setTimeout(() => {
      setIsSpinning(false);
      setResultSegment(segment);

      if (segment.type === 'retry') {
        setRetryMessage('¡Tienes otra oportunidad! Vuelve a girar gratis.');
      } else if (lockedState) {
        onPrizeLocked(lockedState);
      }
    }, 4700);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071A2F]/80 p-4 backdrop-blur-xs"
      onClick={handleBackdropClick}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#FFF3A9]/70 bg-gradient-to-b from-[#071A2F] via-[#0B2846] to-[#071A2F] p-5 text-center text-[#ECEAD9] shadow-2xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Botón cerrar (deshabilitado durante el giro) */}
        <button
          type="button"
          onClick={handleBackdropClick}
          disabled={isSpinning}
          aria-label="Cerrar ruleta"
          className="absolute right-3.5 top-3.5 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[#ECEAD9] transition hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Encabezado */}
        <div className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-[#D90D0D] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#FFF3A9] shadow-sm">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Ruleta Navideña · 1 giro gratis</span>
        </div>

        <h2 className="font-display mt-2.5 text-2xl font-bold text-[#FFF3A9] sm:text-3xl">
          ¡Gana hasta 25% OFF!
        </h2>
        <p className="mt-1 text-xs text-[#ECEAD9]/80 sm:text-sm">
          Tu premio se aplica automáticamente al total de tu carrito.
        </p>

        {/* Contenedor de la ruleta */}
        <div className="relative mx-auto mt-4 flex h-[280px] w-[280px] items-center justify-center sm:h-[310px] sm:w-[310px]">
          {/* Puntero superior fijo */}
          <div className="pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 drop-shadow-md">
            <svg width="34" height="32" viewBox="0 0 34 32" fill="none">
              <path
                d="M17 31L2.5 5.5C1.5 3.7 2.8 1.5 4.8 1.5H29.2C31.2 1.5 32.5 3.7 31.5 5.5L17 31Z"
                fill="#FFF3A9"
                stroke="#D90D0D"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* Rueda giratoria SVG */}
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="h-full w-full drop-shadow-xl"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: isSpinning
                ? 'transform 4.6s cubic-bezier(0.15, 0.85, 0.15, 1)'
                : 'none',
            }}
          >
            {/* Aro exterior */}
            <circle
              cx={CENTER}
              cy={CENTER}
              r={RADIUS + 11}
              fill="#D90D0D"
              stroke="#FFF3A9"
              strokeWidth="3"
            />

            {/* Gajos */}
            {WHEEL_SEGMENTS.map((seg, i) => {
              const midAngle = i * SLICE_ANGLE + SLICE_ANGLE / 2;
              const labelPos = polarToCartesian(CENTER, CENTER, 94, midAngle);
              const subPos = polarToCartesian(CENTER, CENTER, 70, midAngle);
              const textRotation = midAngle;

              return (
                <g key={seg.id}>
                  <path
                    d={describeSlice(i)}
                    fill={seg.bgColor}
                    stroke="#FFF3A9"
                    strokeWidth="2"
                  />
                  <g
                    transform={`rotate(${textRotation}, ${labelPos.x}, ${labelPos.y})`}
                  >
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={seg.textColor}
                      fontSize={seg.id === 'retry' ? '13.5' : '16'}
                      fontWeight="800"
                      fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                    >
                      {seg.label}
                    </text>
                  </g>
                  <g
                    transform={`rotate(${textRotation}, ${subPos.x}, ${subPos.y})`}
                  >
                    <text
                      x={subPos.x}
                      y={subPos.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={seg.subColor}
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                    >
                      {seg.sublabel}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Focos navideños en el borde */}
            {BULB_POSITIONS.map((pos, idx) => (
              <circle
                key={idx}
                cx={pos.x}
                cy={pos.y}
                r="4.2"
                fill={idx % 2 === 0 ? '#FFF3A9' : '#FFFFFF'}
                stroke="#071A2F"
                strokeWidth="1"
              />
            ))}
          </svg>

          {/* Botón central */}
          <button
            type="button"
            onClick={handleSpin}
            disabled={isSpinning || isLockedOutcome}
            className="absolute z-10 flex h-16 w-16 flex-col items-center justify-center rounded-full border-4 border-[#FFF3A9] bg-[#D90D0D] text-[11px] font-extrabold uppercase tracking-wide text-[#FFF3A9] shadow-lg transition hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-90 cursor-pointer"
          >
            {isSpinning ? (
              <RotateCw className="h-5 w-5 animate-spin" />
            ) : (
              <span>{resultSegment?.type === 'retry' ? 'OTRA' : 'GIRAR'}</span>
            )}
          </button>
        </div>

        {/* Estado / Resultado */}
        <div className="mt-4">
          {retryMessage && !isSpinning && (
            <div className="mb-3 rounded-2xl border border-[#76AFDD]/50 bg-[#76AFDD]/20 px-4 py-2.5 text-xs font-bold text-[#FFF3A9]">
              {retryMessage}
            </div>
          )}

          {resultSegment?.type === 'discount' && !isSpinning ? (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[#FFF3A9]/60 bg-[#2D6A4A]/65 p-4">
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFF3A9]">
                  <Gift className="h-4 w-4" />
                  <span>¡Felicidades!</span>
                </div>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  ¡Ganaste {resultSegment.discountPercent}% OFF!
                </p>
                <p className="mt-0.5 text-xs text-[#ECEAD9]/90">
                  Ya quedó guardado en tu dispositivo y se aplicará al total de
                  tu carrito.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-2xl bg-[#FFF3A9] px-6 py-3.5 text-sm font-extrabold text-[#071A2F] shadow-md transition hover:bg-[#ECEAD9] active:scale-[0.99] cursor-pointer"
              >
                ¡Usar mi descuento!
              </button>
            </div>
          ) : resultSegment?.type === 'none' && !isSpinning ? (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[#ECEAD9]/25 bg-white/10 p-4">
                <p className="text-lg font-bold text-[#FFF3A9]">
                  Esta vez no hubo premio
                </p>
                <p className="mt-1 text-xs text-[#ECEAD9]/85">
                  ¡Gracias por participar! Aún tienes precios increíbles en
                  piezas únicas del bazar.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-2xl bg-[#2D6A4A] px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#2D6A4A]/90 active:scale-[0.99] cursor-pointer"
              >
                Explorar el catálogo
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSpin}
              disabled={isSpinning}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FFF3A9] px-6 py-3.5 text-base font-extrabold text-[#071A2F] shadow-md transition hover:bg-[#ECEAD9] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
            >
              {isSpinning ? (
                <>
                  <RotateCw className="h-5 w-5 animate-spin text-[#D90D0D]" />
                  <span>Girando...</span>
                </>
              ) : (
                <span>
                  {resultSegment?.type === 'retry'
                    ? '¡Girar de nuevo!'
                    : '¡Girar la ruleta!'}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
