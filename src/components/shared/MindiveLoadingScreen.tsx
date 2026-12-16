'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import BrandLogo from './BrandLogo';
import MoodBlobCharacter from './MoodBlobCharacter';

type MindiveLoadingScreenProps = {
  message?: string;
  submessage?: string;
  fullScreen?: boolean;
};

const ORBIT_MASCOTS = [
  {
    variant: 'joyful' as const,
    angle: 0,
    glow: 'rgba(250, 204, 21, 0.35)',
  },
  {
    variant: 'calm' as const,
    angle: 90,
    glow: 'rgba(167, 139, 250, 0.35)',
  },
  {
    variant: 'anxious' as const,
    angle: 180,
    glow: 'rgba(251, 146, 60, 0.35)',
  },
  {
    variant: 'tired' as const,
    angle: 270,
    glow: 'rgba(148, 163, 184, 0.35)',
  },
];

export default function MindiveLoadingScreen({
  message = 'Menyiapkan ruang tenangmu…',
  submessage = 'Mengambil pola keseharian bersama MinDive',
  fullScreen = true,
}: MindiveLoadingScreenProps) {
  const stageSize = fullScreen ? 236 : 184;
  const radius = fullScreen ? 86 : 66;
  const mascotBox = fullScreen ? 60 : 48;

  const wrapperClass = fullScreen
    ? 'mindive-enter relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#FAF9FC] px-6 py-12 font-sans text-[#111827]'
    : 'mindive-enter relative flex w-full flex-col items-center justify-center overflow-hidden rounded-3xl border border-[#E9E4F5] bg-white/95 px-6 py-10 font-sans text-[#111827] shadow-[0_12px_32px_rgba(79,49,156,0.06)]';

  return (
    <div
      className={wrapperClass}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      {fullScreen && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#A78BFA]/20 blur-3xl" />
          <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#FB923C]/15 blur-3xl" />
          <div className="absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 rounded-full bg-[#FDE68A]/20 blur-3xl" />
        </div>
      )}

      {/* Orbit Stage */}
      <div
        className="relative flex items-center justify-center"
        style={{ width: stageSize, height: stageSize }}
      >
        {/* Outer soft pulsing halo */}
        <div
          aria-hidden="true"
          className="mindive-pulse-ring absolute inset-4 rounded-full bg-gradient-to-tr from-[#A78BFA]/15 via-[#FDE68A]/15 to-[#FB923C]/15 blur-md"
        />

        {/* Dashed circular orbit guide */}
        <div
          aria-hidden="true"
          className="absolute rounded-full border-2 border-dashed border-[#A78BFA]/30"
          style={{
            width: radius * 2,
            height: radius * 2,
          }}
        />

        {/* Center Brand Medallion */}
        <div
          className={`relative z-10 flex items-center justify-center rounded-full border border-[#E9E4F5] bg-white/95 shadow-[0_10px_28px_rgba(79,49,156,0.12)] backdrop-blur-sm ${
            fullScreen ? 'h-16 w-16' : 'h-12 w-12'
          }`}
        >
          <BrandLogo
            className={
              fullScreen
                ? 'h-10 w-10 object-contain'
                : 'h-7 w-7 object-contain'
            }
            alt="MinDive"
          />
        </div>

        {/* Rotating Orbit Container */}
        <div
          aria-hidden="true"
          className="mindive-orbit absolute inset-0"
        >
          {ORBIT_MASCOTS.map((mascot) => {
            const slotStyle: CSSProperties = {
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: mascotBox,
              height: mascotBox,
              marginTop: -(mascotBox / 2),
              marginLeft: -(mascotBox / 2),
              transform: `rotate(${mascot.angle}deg) translateY(-${radius}px) rotate(-${mascot.angle}deg)`,
            };

            return (
              <div key={mascot.variant} style={slotStyle}>
                {/* Counter-rotate so the mascot stays upright while orbiting */}
                <div className="mindive-counter-orbit flex h-full w-full items-center justify-center">
                  <div className="relative flex items-center justify-center">
                    <div
                      className="absolute inset-1 rounded-full blur-md"
                      style={{ backgroundColor: mascot.glow }}
                    />
                    <MoodBlobCharacter
                      variant={mascot.variant}
                      priority
                      alt=""
                      className={
                        fullScreen
                          ? 'relative h-14 w-14 object-contain drop-shadow-[0_6px_12px_rgba(15,23,42,0.1)]'
                          : 'relative h-11 w-11 object-contain drop-shadow-[0_4px_10px_rgba(15,23,42,0.1)]'
                      }
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Label & Shimmer Progress Bar */}
      <div className="relative z-10 mt-5 flex max-w-sm flex-col items-center text-center">
        <div className="flex items-center gap-2">
          <h2
            className={`font-display font-bold tracking-tight text-[#111827] ${
              fullScreen ? 'text-lg sm:text-xl' : 'text-base'
            }`}
          >
            {message}
          </h2>
          <span className="inline-flex items-center gap-1" aria-hidden="true">
            <span className="mindive-dot-1 h-1.5 w-1.5 rounded-full bg-[#FBBF24]" />
            <span className="mindive-dot-2 h-1.5 w-1.5 rounded-full bg-[#A78BFA]" />
            <span className="mindive-dot-3 h-1.5 w-1.5 rounded-full bg-[#FB923C]" />
          </span>
        </div>

        {submessage ? (
          <p className="mt-1.5 text-xs leading-relaxed text-[#64748B] sm:text-sm">
            {submessage}
          </p>
        ) : null}

        <div
          aria-hidden="true"
          className="mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-[#EDE9FE]"
        >
          <div className="mindive-shimmer h-full w-[200%] rounded-full" />
        </div>
      </div>
    </div>
  );
}

export type MindiveLoadingTransitionProps = {
  loading: boolean;
  message?: string;
  submessage?: string;
  fullScreen?: boolean;
  minDurationMs?: number;
  fadeDurationMs?: number;
  className?: string;
  children?: ReactNode;
};

export function MindiveLoadingTransition({
  loading,
  message,
  submessage,
  fullScreen = false,
  minDurationMs = 1100,
  fadeDurationMs = 650,
  className = '',
  children,
}: MindiveLoadingTransitionProps) {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'hidden'>(
    loading ? 'visible' : 'hidden'
  );
  const phaseRef = useRef<'visible' | 'fading' | 'hidden'>(
    loading ? 'visible' : 'hidden'
  );
  const startedAtRef = useRef<number>(loading ? Date.now() : 0);

  const updatePhase = (nextPhase: 'visible' | 'fading' | 'hidden') => {
    phaseRef.current = nextPhase;
    setPhase(nextPhase);
  };

  useEffect(() => {
    let minTimer: number | undefined;
    let fadeTimer: number | undefined;

    if (loading) {
      if (startedAtRef.current === 0) {
        startedAtRef.current = Date.now();
      }
      updatePhase('visible');
    } else if (phaseRef.current !== 'hidden') {
      const elapsed = startedAtRef.current
        ? Date.now() - startedAtRef.current
        : minDurationMs;
      const remaining = Math.max(0, minDurationMs - elapsed);
      minTimer = window.setTimeout(() => {
        updatePhase('fading');
        fadeTimer = window.setTimeout(() => {
          startedAtRef.current = 0;
          updatePhase('hidden');
        }, fadeDurationMs);
      }, remaining);
    }

    return () => {
      if (minTimer !== undefined) window.clearTimeout(minTimer);
      if (fadeTimer !== undefined) window.clearTimeout(fadeTimer);
    };
  }, [loading, minDurationMs, fadeDurationMs]);

  if (fullScreen) {
    return (
      <>
        {children ? (
          <div
            className={`transition-all ease-[cubic-bezier(0.22,1,0.36,1)] ${
              phase === 'visible' ? 'opacity-0' : 'opacity-100'
            }`}
            style={{ transitionDuration: `${fadeDurationMs}ms` }}
          >
            {children}
          </div>
        ) : null}
        {phase !== 'hidden' ? (
          <div
            className={`fixed inset-0 z-50 transition-all ease-[cubic-bezier(0.22,1,0.36,1)] ${
              phase === 'fading'
                ? 'pointer-events-none scale-[1.015] opacity-0'
                : 'scale-100 opacity-100'
            }`}
            style={{ transitionDuration: `${fadeDurationMs}ms` }}
          >
            <MindiveLoadingScreen
              fullScreen
              message={message}
              submessage={submessage}
            />
          </div>
        ) : null}
      </>
    );
  }

  return (
    <div className={`relative ${phase !== 'hidden' ? 'min-h-[340px]' : ''} ${className}`}>
      <div
        className={`transition-all ease-[cubic-bezier(0.22,1,0.36,1)] ${
          phase === 'visible'
            ? 'pointer-events-none translate-y-2 opacity-0'
            : 'translate-y-0 opacity-100'
        }`}
        style={{ transitionDuration: `${fadeDurationMs}ms` }}
      >
        {children}
      </div>
      {phase !== 'hidden' ? (
        <div
          className={`absolute inset-0 z-20 flex items-start justify-center transition-all ease-[cubic-bezier(0.22,1,0.36,1)] ${
            phase === 'fading'
              ? 'pointer-events-none scale-[0.985] opacity-0'
              : 'scale-100 opacity-100'
          }`}
          style={{ transitionDuration: `${fadeDurationMs}ms` }}
        >
          <MindiveLoadingScreen
            fullScreen={false}
            message={message}
            submessage={submessage}
          />
        </div>
      ) : null}
    </div>
  );
}
