import React from 'react';

interface MortuaryBedIconProps {
  className?: string;
}

/**
 * Custom Lucide-style 24x24 stroke icon representing a mortuary gurney / brankar jenazah
 * (flat stainless steel tray, push handle, lower frame, and caster wheels — no bedroom pillows).
 */
export const MortuaryBedIcon: React.FC<MortuaryBedIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {/* Push handle on left */}
    <path d="M3 8h2v4" />
    {/* Flat stainless mortuary tray */}
    <rect x="4" y="10" width="17" height="3" rx="1" />
    {/* Legs & lower stretcher crossbar */}
    <path d="M6 13v5" />
    <path d="M18 13v5" />
    <path d="M6 16h12" />
    {/* Caster wheels */}
    <circle cx="6" cy="19.5" r="1.5" />
    <circle cx="18" cy="19.5" r="1.5" />
  </svg>
);
