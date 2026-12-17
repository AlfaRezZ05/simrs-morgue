import React, { useEffect, useRef } from 'react';

interface FlowerPlacement {
  id: string;
  kind: 'lily' | 'krisan';
  x: string;
  y: string;
  size: number;
  rotate: number;
  depth: number; // parallax multiplier
  opacity: number;
  swayClass: string;
}

const FLOWER_PLACEMENTS: FlowerPlacement[] = [
  // Top-right cluster (Casablanca lilies + krisan)
  { id: 'tr-l1', kind: 'lily', x: '84%', y: '-2%', size: 230, rotate: -18, depth: 1.2, opacity: 0.42, swayClass: 'animate-flower-sway-a' },
  { id: 'tr-k1', kind: 'krisan', x: '73%', y: '4%', size: 130, rotate: 14, depth: 0.8, opacity: 0.38, swayClass: 'animate-flower-sway-b' },
  { id: 'tr-k2', kind: 'krisan', x: '91%', y: '18%', size: 115, rotate: -26, depth: 1.4, opacity: 0.35, swayClass: 'animate-flower-sway-a' },

  // Bottom-right rich cluster
  { id: 'br-l1', kind: 'lily', x: '80%', y: '72%', size: 250, rotate: 22, depth: 1.5, opacity: 0.44, swayClass: 'animate-flower-sway-b' },
  { id: 'br-l2', kind: 'lily', x: '66%', y: '82%', size: 175, rotate: -32, depth: 0.9, opacity: 0.34, swayClass: 'animate-flower-sway-a' },
  { id: 'br-k1', kind: 'krisan', x: '89%', y: '56%', size: 135, rotate: 10, depth: 1.1, opacity: 0.36, swayClass: 'animate-flower-sway-b' },
  { id: 'br-k2', kind: 'krisan', x: '73%', y: '67%', size: 105, rotate: -12, depth: 0.7, opacity: 0.32, swayClass: 'animate-flower-sway-a' },

  // Bottom-left calm cluster (clear of desktop sidebar)
  { id: 'bl-l1', kind: 'lily', x: '18%', y: '75%', size: 210, rotate: -14, depth: 1.1, opacity: 0.36, swayClass: 'animate-flower-sway-a' },
  { id: 'bl-k1', kind: 'krisan', x: '30%', y: '84%', size: 120, rotate: 28, depth: 0.85, opacity: 0.34, swayClass: 'animate-flower-sway-b' },

  // Mid-left soft accent
  { id: 'ml-k1', kind: 'krisan', x: '20%', y: '20%', size: 110, rotate: -20, depth: 0.65, opacity: 0.28, swayClass: 'animate-flower-sway-b' },
];

const FLOATING_PETALS = [
  { left: '12%', size: 15, dur: '20s', delay: '-3s', dx: '34px', rot: '190deg', color: '#FFFFFF' },
  { left: '28%', size: 12, dur: '24s', delay: '-10s', dx: '-28px', rot: '-170deg', color: '#9FE2EE' },
  { left: '45%', size: 14, dur: '22s', delay: '-6s', dx: '40px', rot: '240deg', color: '#EAF7ED' },
  { left: '63%', size: 16, dur: '19s', delay: '-13s', dx: '-36px', rot: '-210deg', color: '#FFFFFF' },
  { left: '78%', size: 13, dur: '23s', delay: '-7s', dx: '28px', rot: '180deg', color: '#E0FAFF' },
  { left: '90%', size: 11, dur: '26s', delay: '-16s', dx: '-26px', rot: '-195deg', color: '#FFFFFF' },
];

/** Detailed vector Casablanca Lily (6 layered curved petals, veins, green throat, amber stamens) */
const CasablancaLilySvg: React.FC<{ size: number }> = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 220 220"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <radialGradient id="lilyPetalGrad" cx="50%" cy="85%" r="85%">
        <stop offset="0%" stopColor="#CBEAD2" />
        <stop offset="28%" stopColor="#F5FBF7" />
        <stop offset="78%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#D8EEF8" />
      </radialGradient>
      <linearGradient id="lilyLeafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#80A4D4" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#9FE2EE" stopOpacity="0.35" />
      </linearGradient>
    </defs>

    {/* Subtle botanical leaves behind lily */}
    <g fill="url(#lilyLeafGrad)">
      <path d="M110 112 C72 86 30 92 14 114 C36 124 76 126 110 112 Z" />
      <path d="M110 112 C148 134 190 132 208 108 C184 96 146 98 110 112 Z" />
      <path d="M110 112 C94 152 102 190 124 208 C134 184 130 148 110 112 Z" />
    </g>

    {/* Back 3 sepals/petals (60°, 180°, 300°) */}
    {[30, 150, 270].map((deg) => (
      <g key={deg} transform={`rotate(${deg} 110 110)`}>
        <path
          d="M110 110 C92 84 88 44 110 16 C132 44 128 84 110 110 Z"
          fill="url(#lilyPetalGrad)"
          stroke="#80A4D4"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
        <path
          d="M110 106 C109 76 109 48 110 24"
          stroke="#9FE2EE"
          strokeOpacity="0.7"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
    ))}

    {/* Front 3 broad curved Casablanca petals (0°, 120°, 240°) */}
    {[90, 210, 330].map((deg) => (
      <g key={deg} transform={`rotate(${deg} 110 110)`}>
        <path
          d="M110 110 C82 88 76 42 110 12 C144 42 138 88 110 110 Z"
          fill="url(#lilyPetalGrad)"
          stroke="#7B75C9"
          strokeOpacity="0.28"
          strokeWidth="1.1"
        />
        {/* Midrib & delicate side veins */}
        <path
          d="M110 104 C110 74 110 44 110 20"
          stroke="#A8D5B8"
          strokeOpacity="0.75"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M110 82 C100 68 96 54 98 40 M110 82 C120 68 124 54 122 40"
          stroke="#9FE2EE"
          strokeOpacity="0.45"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
      </g>
    ))}

    {/* Pale-green lily throat */}
    <circle cx="110" cy="110" r="11" fill="#BCE3C5" fillOpacity="0.75" />

    {/* Fine filaments & warm amber-brown anthers (stamens) */}
    {[
      { x2: 96, y2: 86, ax: 94, ay: 83, rot: -25 },
      { x2: 105, y2: 80, ax: 105, ay: 77, rot: -8 },
      { x2: 118, y2: 82, ax: 120, ay: 79, rot: 14 },
      { x2: 128, y2: 92, ax: 131, ay: 90, rot: 35 },
      { x2: 100, y2: 96, ax: 98, ay: 94, rot: -40 },
      { x2: 122, y2: 100, ax: 125, ay: 99, rot: 45 },
    ].map((s, i) => (
      <g key={i}>
        <path
          d={`M110 110 Q ${(110 + s.x2) / 2} ${(110 + s.y2) / 2 - 4} ${s.x2} ${s.y2}`}
          stroke="#9EC89B"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <ellipse
          cx={s.ax}
          cy={s.ay}
          rx="4.6"
          ry="2.2"
          transform={`rotate(${s.rot} ${s.ax} ${s.ay})`}
          fill="#B97328"
        />
      </g>
    ))}

    {/* Central pistil */}
    <path d="M110 110 L111 86" stroke="#85B883" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="111" cy="84.5" r="3" fill="#6E9E72" />
  </svg>
);

/** Detailed vector Chrysanthemum (Krisan) with multi-layered radiating white & frosted-blue petals */
const KrisanSvg: React.FC<{ size: number }> = ({ size }) => {
  const outerAngles = Array.from({ length: 18 }, (_, i) => i * 20);
  const midAngles = Array.from({ length: 14 }, (_, i) => i * (360 / 14) + 10);
  const innerAngles = Array.from({ length: 10 }, (_, i) => i * 36 + 5);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Outer petals */}
      {outerAngles.map((deg) => (
        <g key={`o-${deg}`} transform={`rotate(${deg} 90 90)`}>
          <path
            d="M90 90 C82 68 83 34 90 14 C97 34 98 68 90 90 Z"
            fill="#FFFFFF"
            fillOpacity="0.92"
            stroke="#80A4D4"
            strokeOpacity="0.32"
            strokeWidth="0.9"
          />
        </g>
      ))}
      {/* Mid Frosted-Blue tinted petals */}
      {midAngles.map((deg) => (
        <g key={`m-${deg}`} transform={`rotate(${deg} 90 90)`}>
          <path
            d="M90 90 C84 72 85 46 90 30 C95 46 96 72 90 90 Z"
            fill="#E0FAFF"
            fillOpacity="0.9"
            stroke="#7B75C9"
            strokeOpacity="0.25"
            strokeWidth="0.8"
          />
        </g>
      ))}
      {/* Inner delicate petals */}
      {innerAngles.map((deg) => (
        <g key={`i-${deg}`} transform={`rotate(${deg} 90 90)`}>
          <path
            d="M90 90 C86 78 86 60 90 48 C94 60 94 78 90 90 Z"
            fill="#EAF7ED"
            stroke="#9FE2EE"
            strokeOpacity="0.6"
            strokeWidth="0.8"
          />
        </g>
      ))}
      {/* Soft botanical core */}
      <circle cx="90" cy="90" r="11" fill="#C9E7CB" />
      <circle cx="90" cy="90" r="6" fill="#E6D28B" fillOpacity="0.85" />
    </svg>
  );
};

/**
 * Lightweight, razor-sharp interactive vector live wallpaper featuring Casablanca Lilies &
 * Chrysanthemums (Krisan). Responds smoothly to cursor movement at 60fps with zero React re-renders.
 */
export const LilyBackground: React.FC = () => {
  const flowerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const auraRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let nx = 0;
    let ny = 0;
    let curNx = 0;
    let curNy = 0;
    let pointerX = window.innerWidth * 0.65;
    let pointerY = window.innerHeight * 0.35;
    let curPX = pointerX;
    let curPY = pointerY;
    let rafId = 0;

    const handleMouseMove = (e: MouseEvent) => {
      nx = (e.clientX / window.innerWidth - 0.5) * 2;
      ny = (e.clientY / window.innerHeight - 0.5) * 2;
      pointerX = e.clientX;
      pointerY = e.clientY;
    };

    const tick = () => {
      curNx += (nx - curNx) * 0.06;
      curNy += (ny - curNy) * 0.06;
      curPX += (pointerX - curPX) * 0.08;
      curPY += (pointerY - curPY) * 0.08;

      for (let i = 0; i < FLOWER_PLACEMENTS.length; i++) {
        const el = flowerRefs.current[i];
        if (!el) continue;
        const f = FLOWER_PLACEMENTS[i];
        const tx = -curNx * 18 * f.depth;
        const ty = -curNy * 14 * f.depth;
        const tilt = curNx * 3.5 * f.depth;
        el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotate(${(f.rotate + tilt).toFixed(2)}deg)`;
      }

      if (auraRef.current) {
        auraRef.current.style.transform = `translate3d(${(curPX - 220).toFixed(1)}px, ${(curPY - 220).toFixed(1)}px, 0)`;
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
      {/* Interactive cursor aura */}
      <div
        ref={auraRef}
        className="hidden md:block absolute top-0 left-0 w-[440px] h-[440px] rounded-full will-change-transform opacity-45 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(159,226,238,0.6) 0%, rgba(128,164,212,0.25) 45%, rgba(234,247,237,0) 75%)',
        }}
      />

      {/* Interactive multi-depth vector Casablanca Lilies & Chrysanthemums */}
      {FLOWER_PLACEMENTS.map((f, idx) => (
        <div
          key={f.id}
          ref={(el) => {
            flowerRefs.current[idx] = el;
          }}
          className="absolute will-change-transform"
          style={{
            left: f.x,
            top: f.y,
            opacity: f.opacity,
            transform: `rotate(${f.rotate}deg)`,
          }}
        >
          <div className={f.swayClass}>
            {f.kind === 'lily' ? (
              <CasablancaLilySvg size={f.size} />
            ) : (
              <KrisanSvg size={f.size} />
            )}
          </div>
        </div>
      ))}

      {/* Gently drifting vector petals */}
      <div className="absolute inset-0 overflow-hidden">
        {FLOATING_PETALS.map((p, idx) => (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            fill="none"
            className="animate-petal-drift absolute top-0"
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
              fillOpacity="0.8"
            />
          </svg>
        ))}
      </div>
    </div>
  );
};
