import React from 'react';
import floralBg from '../../assets/floral-bg.jpeg';

/**
 * Calm, low-opacity photorealistic white Casablanca lily & chrysanthemum (krisan)
 * botanical background layered softly over the Honeydew/Light Cyan canvas.
 */
export const LilyBackground: React.FC = () => (
  <div
    className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    aria-hidden="true"
  >
    <img
      src={floralBg}
      alt=""
      className="w-full h-full object-cover opacity-[0.28] mix-blend-multiply"
    />
    <div className="absolute inset-0 bg-gradient-to-br from-[#EAF7ED]/40 via-[#E0FAFF]/30 to-[#9FE2EE]/20" />
  </div>
);
