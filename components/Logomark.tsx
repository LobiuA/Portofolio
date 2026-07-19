// components/Logomark.tsx
// Mark A: J-form + REC timecode dot. Monochrome, currentColor (inherits --ink).
// Single source geometry — mirrored in app/icon.svg (favicon) at 64u scale.

export default function Logomark({
  size = 28,
  className,
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path d="M44 30 H84" stroke="currentColor" strokeWidth="10" strokeLinecap="square" />
      <path
        d="M74 30 V72 C74 86 63 96 49 96 C39 96 31 90 28 81"
        stroke="currentColor"
        strokeWidth="10"
        strokeLinecap="square"
      />
      <circle cx="94" cy="30" r="7" fill="currentColor" />
    </svg>
  )
}
