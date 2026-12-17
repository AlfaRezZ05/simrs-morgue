import React from 'react';

interface HospitalLogoProps {
  className?: string;
  variant?: 'filled' | 'print';
}

/**
 * Custom SVG Hospital Logo for RSU Famindrea Medika
 * Features a modern 3-wing hospital building silhouette with a medical cross (+)
 * styled in the SIMRS Indigo/Lavender color palette (#635F9E / #4B4782 / #EAE8F5).
 */
export const HospitalLogo: React.FC<HospitalLogoProps> = ({
  className = 'w-10 h-10',
  variant = 'filled',
}) => {
  const isPrint = variant === 'print';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logo RSU Famindrea Medika"
    >
      <defs>
        <linearGradient id="famindreaBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#726EB0" />
          <stop offset="100%" stopColor="#4B4782" />
        </linearGradient>
      </defs>

      {/* Rounded Emblem Background */}
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="14"
        fill={isPrint ? '#F8F7FC' : 'url(#famindreaBg)'}
        stroke={isPrint ? '#4B4782' : '#9B97D1'}
        strokeOpacity={isPrint ? 1 : 0.45}
        strokeWidth="2.2"
      />

      {/* Left Wing Building */}
      <rect
        x="10"
        y="30"
        width="11"
        height="22"
        rx="2"
        fill={isPrint ? '#C7C4EB' : '#C7C4EB'}
        fillOpacity={isPrint ? 0.65 : 0.85}
      />
      {/* Right Wing Building */}
      <rect
        x="43"
        y="30"
        width="11"
        height="22"
        rx="2"
        fill={isPrint ? '#C7C4EB' : '#C7C4EB'}
        fillOpacity={isPrint ? 0.65 : 0.85}
      />

      {/* Main Central Hospital Tower */}
      <rect
        x="20"
        y="17"
        width="24"
        height="35"
        rx="3"
        fill={isPrint ? '#635F9E' : '#FFFFFF'}
      />

      {/* Medical Cross (+) Emblem on Central Tower */}
      <rect
        x="29.5"
        y="21.5"
        width="5"
        height="13"
        rx="1.2"
        fill={isPrint ? '#FFFFFF' : '#635F9E'}
      />
      <rect
        x="25.5"
        y="25.5"
        width="13"
        height="5"
        rx="1.2"
        fill={isPrint ? '#FFFFFF' : '#635F9E'}
      />

      {/* Left Wing Windows */}
      <rect x="13" y="34" width="2.5" height="3.2" rx="0.6" fill={isPrint ? '#4B4782' : '#524E8A'} />
      <rect x="16.5" y="34" width="2.5" height="3.2" rx="0.6" fill={isPrint ? '#4B4782' : '#524E8A'} />
      <rect x="13" y="40" width="2.5" height="3.2" rx="0.6" fill={isPrint ? '#4B4782' : '#524E8A'} />
      <rect x="16.5" y="40" width="2.5" height="3.2" rx="0.6" fill={isPrint ? '#4B4782' : '#524E8A'} />

      {/* Right Wing Windows */}
      <rect x="45" y="34" width="2.5" height="3.2" rx="0.6" fill={isPrint ? '#4B4782' : '#524E8A'} />
      <rect x="48.5" y="34" width="2.5" height="3.2" rx="0.6" fill={isPrint ? '#4B4782' : '#524E8A'} />
      <rect x="45" y="40" width="2.5" height="3.2" rx="0.6" fill={isPrint ? '#4B4782' : '#524E8A'} />
      <rect x="48.5" y="40" width="2.5" height="3.2" rx="0.6" fill={isPrint ? '#4B4782' : '#524E8A'} />

      {/* Main Entrance Door */}
      <path
        d="M28 52V43.5C28 42.12 29.12 41 30.5 41H33.5C34.88 41 36 42.12 36 43.5V52H28Z"
        fill={isPrint ? '#EAE8F5' : '#635F9E'}
      />

      {/* Base Ground Line */}
      <rect
        x="8"
        y="51"
        width="48"
        height="2.5"
        rx="1.25"
        fill={isPrint ? '#4B4782' : '#EAE8F5'}
      />
    </svg>
  );
};
