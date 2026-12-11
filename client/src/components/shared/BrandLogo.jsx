import { useId } from 'react';

/**
 * Official InventIQ brand mark: keeps the original isometric cardboard parcel box
 * colors (#E4BA91 / #C68E64 / #DCA87C + #7D543F tape) over our website's
 * Electric Blue (#007AFF) -> Midnight Navy (#021D3A) squircle backdrop.
 */
export default function BrandLogo({ size = 32, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const bgId = `iq-bg-${uid}`;
  const topId = `iq-top-${uid}`;
  const leftId = `iq-left-${uid}`;
  const rightId = `iq-right-${uid}`;
  const clipId = `iq-clip-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#178AFE" />
          <stop offset="55%" stopColor="#007AFF" />
          <stop offset="100%" stopColor="#021D3A" />
        </linearGradient>
        <linearGradient id={topId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E4BA91" />
          <stop offset="100%" stopColor="#CE986B" />
        </linearGradient>
        <linearGradient id={leftId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#C68E64" />
          <stop offset="100%" stopColor="#A86E46" />
        </linearGradient>
        <linearGradient id={rightId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#DCA87C" />
          <stop offset="100%" stopColor="#B0774E" />
        </linearGradient>
        <clipPath id={clipId}>
          <path d="M61 24 Q64 22.3 67 24 L98 42 Q101 43.8 101 47.2 L101 82.8 Q101 86.2 98 88 L67 106 Q64 107.7 61 106 L30 88 Q27 86.2 27 82.8 L27 47.2 Q27 43.8 30 42 Z" />
        </clipPath>
      </defs>

      <rect width="128" height="128" rx="34" fill={`url(#${bgId})`} />
      <rect
        x="2"
        y="2"
        width="124"
        height="124"
        rx="32"
        fill="none"
        stroke="rgba(255,255,255,0.18)"
        strokeWidth="2"
      />

      <g clipPath={`url(#${clipId})`}>
        <path d="M64 22 L101 43.5 L64 65 L27 43.5 Z" fill={`url(#${topId})`} />
        <path d="M27 43.5 L64 65 L64 108 L27 86.5 Z" fill={`url(#${leftId})`} />
        <path d="M64 65 L101 43.5 L101 86.5 L64 108 Z" fill={`url(#${rightId})`} />

        {/* Original brown packing tape */}
        <path d="M77 29.5 L88 35.8 L51 57.3 L40 51 Z" fill="#7D543F" />
        <path d="M40 51 L51 57.3 L51 72 L40 65.7 Z" fill="#926956" />

        {/* Subtle creases */}
        <path d="M27 43.5 L64 65 L101 43.5" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="1.6" />
        <path d="M64 65 L64 108" fill="none" stroke="rgba(90,50,25,0.20)" strokeWidth="1.5" />

        {/* Shipping label sticker */}
        <path d="M49 84 L59 89.8 L59 98.5 L49 92.7 Z" fill="#E3DCE6" />
      </g>
    </svg>
  );
}
