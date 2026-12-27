// The app icon as an inline SVG (same drawing as public/favicon.svg)
export default function BrandMark({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true" className="brand-mark">
      <rect width="512" height="512" rx="113" fill="var(--ink)" />
      <g transform="translate(20.5 20.5) scale(0.92) translate(0 -22)">
        <rect x="106" y="322" width="300" height="60" rx="22" fill="var(--highlight)" transform="rotate(-5 256 352)" />
        <path d="M146 262 L222 336 L370 168" fill="none" stroke="#fff" strokeWidth="58" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
