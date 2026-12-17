import React from 'react';

interface HospitalLogoProps {
  className?: string;
  variant?: 'filled' | 'print';
}

/**
 * Clean, clinical Swiss-style medical emblem for RSU Famindrea Medika.
 * Simple geometric proportions that scale crisply from 16px favicon to A4 print.
 */
export const HospitalLogo: React.FC<HospitalLogoProps> = ({
  className = 'w-10 h-10',
  variant = 'filled',
}) => {
  const isPrint = variant === 'print';

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logo RSU Famindrea Medika"
    >
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="9"
        fill={isPrint ? '#FFFFFF' : '#635F9E'}
        stroke={isPrint ? '#0F172A' : 'none'}
        strokeWidth={isPrint ? '2' : '0'}
      />
      {/* Subtle architectural frame */}
      <rect
        x="5.5"
        y="5.5"
        width="29"
        height="29"
        rx="5.5"
        stroke={isPrint ? '#635F9E' : '#FFFFFF'}
        strokeOpacity={isPrint ? 0.5 : 0.25}
        strokeWidth="1.25"
      />
      {/* Bold Swiss Medical Cross */}
      <path
        d="M17.25 11H22.75V17.25H29V22.75H22.75V29H17.25V22.75H11V17.25H17.25V11Z"
        fill={isPrint ? '#0F172A' : '#FFFFFF'}
      />
    </svg>
  );
};
