// components/Logomark.tsx
// Punctuation monogram: a typographic J followed by a full stop.
// The period is punctuation, not a broadcast status light.

export default function Logomark({
  size = 28,
  className,
}: {
  size?: number
  className?: string
}) {
  return (
    <span
      className={className}
      aria-hidden="true"
      style={{
        display: 'inline-block',
        fontFamily: 'var(--font-sans)',
        fontSize: `${size}px`,
        fontWeight: 500,
        lineHeight: 0.8,
        letterSpacing: '-0.1em',
      }}
    >
      J<span style={{ color: 'var(--ink-2)', marginLeft: '0.06em' }}>.</span>
    </span>
  )
}
