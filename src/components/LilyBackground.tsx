import React from 'react';

/**
 * Subtle, low-opacity botanical water-lily SVG watermark for a calm, serene background.
 * Uses Frosted Blue (#9FE2EE), Wisteria Blue (#80A4D4), and Medium Slate Blue (#7B75C9).
 */
export const LilyBackground: React.FC = () => (
  <div
    className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    aria-hidden="true"
  >
    {/* Top-right lily cluster */}
    <svg
      viewBox="0 0 360 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="absolute -top-10 -right-10 w-[340px] h-[340px] opacity-[0.14]"
    >
      {/* Lily pad */}
      <path
        d="M210 210 C150 210 110 165 110 110 C110 60 155 25 210 25 C265 25 310 65 310 120 C310 160 280 195 238 205 L210 120 Z"
        fill="#9FE2EE"
      />
      {/* Outer petals */}
      <path d="M210 65 C195 95 190 125 210 148 C230 125 225 95 210 65 Z" fill="#7B75C9" />
      <path d="M168 92 C175 122 192 140 210 148 C198 122 186 102 168 92 Z" fill="#80A4D4" />
      <path d="M252 92 C245 122 228 140 210 148 C222 122 234 102 252 92 Z" fill="#80A4D4" />
      <path d="M150 128 C172 142 192 148 210 148 C192 135 172 128 150 128 Z" fill="#9FE2EE" />
      <path d="M270 128 C248 142 228 148 210 148 C228 135 248 128 270 128 Z" fill="#9FE2EE" />
    </svg>

    {/* Bottom-right soft lily */}
    <svg
      viewBox="0 0 320 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="absolute -bottom-12 right-12 w-[300px] h-[300px] opacity-[0.12]"
    >
      <circle cx="170" cy="195" r="88" fill="#9FE2EE" />
      <path d="M170 195 L258 175 L170 195 Z" stroke="#EAF7ED" strokeWidth="14" />
      <path d="M170 102 C152 135 150 168 170 192 C190 168 188 135 170 102 Z" fill="#7B75C9" />
      <path d="M122 130 C134 162 152 180 170 192 C158 164 142 142 122 130 Z" fill="#80A4D4" />
      <path d="M218 130 C206 162 188 180 170 192 C182 164 198 142 218 130 Z" fill="#80A4D4" />
    </svg>

    {/* Bottom-left subtle lily pad */}
    <svg
      viewBox="0 0 260 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="hidden lg:block absolute bottom-6 left-72 w-[210px] h-[210px] opacity-[0.10]"
    >
      <path
        d="M130 220 C75 220 35 180 35 130 C35 80 75 40 130 40 C180 40 220 78 220 128 C220 165 196 196 160 212 L130 130 Z"
        fill="#80A4D4"
      />
      <path d="M130 78 C118 104 116 126 130 144 C144 126 142 104 130 78 Z" fill="#7B75C9" />
      <path d="M98 102 C106 124 118 138 130 144 C122 122 112 108 98 102 Z" fill="#9FE2EE" />
      <path d="M162 102 C154 124 142 138 130 144 C138 122 148 108 162 102 Z" fill="#9FE2EE" />
    </svg>
  </div>
);
