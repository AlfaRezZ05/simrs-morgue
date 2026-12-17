import React, { useEffect, useRef } from 'react';
import floralBg from '../../assets/floral-bg.jpeg';

const FLOATING_PETALS = [
  { left: '8%', size: 16, dur: '19s', delay: '-2s', dx: '36px', rot: '200deg', color: '#FFFFFF' },
  { left: '19%', size: 12, dur: '24s', delay: '-9s', dx: '-28px', rot: '-180deg', color: '#9FE2EE' },
  { left: '31%', size: 14, dur: '21s', delay: '-5s', dx: '44px', rot: '260deg', color: '#EAF7ED' },
  { left: '46%', size: 11, dur: '26s', delay: '-14s', dx: '-34px', rot: '-210deg', color: '#FFFFFF' },
  { left: '58%', size: 17, dur: '20s', delay: '-4s', dx: '30px', rot: '190deg', color: '#E0FAFF' },
  { left: '70%', size: 13, dur: '23s', delay: '-11s', dx: '-42px', rot: '-240deg', color: '#FFFFFF' },
  { left: '82%', size: 15, dur: '18s', delay: '-7s', dx: '26px', rot: '175deg', color: '#9FE2EE' },
  { left: '91%', size: 12, dur: '25s', delay: '-16s', dx: '-30px', rot: '-195deg', color: '#EAF7ED' },
];

/**
 * Interactive live-wallpaper background with realistic Casablanca lily & chrysanthemum artwork,
 * smooth 60fps cursor parallax + soft Wisteria/Frosted Blue aura, and gently drifting petals.
 */
export const LilyBackground: React.FC = () => {
  const parallaxRef = useRef<HTMLDivElement | null>(null);
  const auraRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let pointerX = window.innerWidth * 0.6;
    let pointerY = window.innerHeight * 0.4;
    let curPointerX = pointerX;
    let curPointerY = pointerY;
    let rafId = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2; // -1..1
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      targetX = nx * -16;
      targetY = ny * -12;
      pointerX = e.clientX;
      pointerY = e.clientY;
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.06;
      currentY += (targetY - currentY) * 0.06;
      curPointerX += (pointerX - curPointerX) * 0.08;
      curPointerY += (pointerY - curPointerY) * 0.08;

      if (parallaxRef.current) {
        parallaxRef.current.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;
      }
      if (auraRef.current) {
        auraRef.current.style.transform = `translate3d(${(curPointerX - 220).toFixed(1)}px, ${(curPointerY - 220).toFixed(1)}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Parallax & gentle breathing realistic floral layer */}
      <div ref={parallaxRef} className="absolute -inset-6 will-change-transform">
        <img
          src={floralBg}
          alt=""
          className="w-full h-full object-cover opacity-[0.28] mix-blend-multiply animate-floral-breathe"
        />
      </div>

      {/* Soft interactive cursor glow */}
      <div
        ref={auraRef}
        className="hidden md:block absolute top-0 left-0 w-[440px] h-[440px] rounded-full will-change-transform opacity-45 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(159,226,238,0.65) 0%, rgba(128,164,212,0.28) 45%, rgba(234,247,237,0) 75%)',
        }}
      />

      {/* Calm ambient gradient veil */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#EAF7ED]/35 via-[#E0FAFF]/25 to-[#9FE2EE]/15" />

      {/* Gently drifting lily/krisan petals */}
      <div className="absolute inset-0 overflow-hidden">
        {FLOATING_PETALS.map((p, idx) => (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            fill="none"
            className="animate-petal-drift absolute top-0 drop-shadow-xs"
            style={
              {
                left: p.left,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDelay: p.delay,
                '--drift-dur': p.dur,
                '--drift-x': p.dx,
                '--drift-rot': p.rot,
              } as React.CSSProperties
            }
          >
            <path
              d="M12 2C9.2 6.4 7.5 10.6 8.5 15.2C9.2 18.4 10.8 20.5 12 22C13.2 20.5 14.8 18.4 15.5 15.2C16.5 10.6 14.8 6.4 12 2Z"
              fill={p.color}
              fillOpacity="0.85"
            />
          </svg>
        ))}
      </div>
    </div>
  );
};
