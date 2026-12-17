import React from 'react';

interface MortuaryBedIconProps {
  className?: string;
}

/**
 * Minimal Lucide-matched 24x24 clinical stretcher/gurney icon.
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
    <path d="M2 11h20" />
    <path d="M4 11v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" />
    <path d="M7 14l-1.5 4" />
    <path d="M17 14l1.5 4" />
    <circle cx="5.5" cy="19.5" r="1.5" />
    <circle cx="18.5" cy="19.5" r="1.5" />
  </svg>
);
