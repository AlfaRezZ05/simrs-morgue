import React from 'react';

interface HospitalLogoProps {
  className?: string;
  variant?: 'filled' | 'print';
}

/**
 * Minimalist architectural hospital emblem for RSU Famindrea Medika.
 * Clean flat vector geometry matching the SIMRS Indigo/Slate palette.
 */
export const HospitalLogo: React.FC<HospitalLogoProps> = ({
  className = 'w-10 h-10',
  variant = 'filled',
}) => {
  const isPrint = variant === 'print';
  const bgFill = isPrint ? '#FFFFFF' : '#105666';
  const strokeColor = isPrint ? '#0A3323' : 'none';
  const mainFill = isPrint ? '#0A3323' : '#F7F4D5';
  const accentFill = isPrint ? '#839958' : '#839958';
  const crossFill = isPrint ? '#FFFFFF' : '#D3968C';
  const doorFill = isPrint ? '#F7F4D5' : '#0A3323';

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logo RSU Famindrea Medika"
    >
      {/* Flat Rounded Square Badge */}
      <rect
        x="1"
        y="1"
        width="46"
        height="46"
        rx="10"
        fill={bgFill}
        stroke={strokeColor}
        strokeWidth={isPrint ? '2' : '0'}
      />

      {/* Minimalist Side Wings */}
      <path
        d="M9 36V23C9 22.45 9.45 22 10 22H15V36H9Z"
        fill={accentFill}
      />
      <path
        d="M33 22H38C38.55 22 39 22.45 39 23V36H33V22Z"
        fill={accentFill}
      />

      {/* Central Hospital Building */}
      <path
        d="M15 13C15 11.9 15.9 11 17 11H31C32.1 11 33 11.9 33 13V36H15V13Z"
        fill={mainFill}
      />

      {/* Clean Medical Cross (+) */}
      <path
        d="M22.25 15.5H25.75V19.75H30V23.25H25.75V27.5H22.25V23.25H18V19.75H22.25V15.5Z"
        fill={crossFill}
      />

      {/* Simple Entrance Cutout */}
      <rect x="21.5" y="30.5" width="5" height="5.5" rx="1" fill={doorFill} />

      {/* Subtle Ground Baseline */}
      <rect x="7" y="36" width="34" height="2" rx="1" fill={mainFill} />
    </svg>
  );
};
