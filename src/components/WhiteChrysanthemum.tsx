import React from 'react';

interface WhiteChrysanthemumProps {
  className?: string;
  opacity?: number;
}

/**
 * Ornamen Bunga Krisan Putih (simbol penghormatan & ketenangan)
 */
export const WhiteChrysanthemum: React.FC<WhiteChrysanthemumProps> = ({
  className = 'w-12 h-12',
  opacity = 1,
}) => {
  const outerPetals = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const innerPetals = Array.from({ length: 12 }, (_, i) => i * 30 + 15);

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ opacity }}
      aria-hidden="true"
    >
      {/* Subtle Brook Green leaves */}
      <path
        d="M28 84C18 76 16 62 26 56C34 62 36 74 28 84Z"
        fill="#AABAAE"
        fillOpacity="0.55"
      />
      <path
        d="M92 84C102 76 104 62 94 56C86 62 84 74 92 84Z"
        fill="#AABAAE"
        fillOpacity="0.55"
      />

      {/* Outer white petals */}
      <g transform="translate(60 60)">
        {outerPetals.map((deg) => (
          <ellipse
            key={`o-${deg}`}
            cx="0"
            cy="-32"
            rx="7"
            ry="20"
            fill="#FFFFFF"
            stroke="#E3D6BF"
            strokeWidth="1"
            transform={`rotate(${deg})`}
          />
        ))}
        {/* Inner white petals */}
        {innerPetals.map((deg) => (
          <ellipse
            key={`i-${deg}`}
            cx="0"
            cy="-20"
            rx="5.5"
            ry="14"
            fill="#FAF8F4"
            stroke="#D9CEB8"
            strokeWidth="0.9"
            transform={`rotate(${deg})`}
          />
        ))}
        {/* Warm Pomelo Olive / Chalk center */}
        <circle cx="0" cy="0" r="10" fill="#E3D6BF" />
        <circle cx="0" cy="0" r="6.5" fill="#9F9679" fillOpacity="0.65" />
        <circle cx="0" cy="0" r="3" fill="#FFFDF8" />
      </g>
    </svg>
  );
};
