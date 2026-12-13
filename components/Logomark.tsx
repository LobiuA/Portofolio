// components/Logomark.tsx
// CRT Signal-Warp "TJ" monogram (locked asset, no capsule wrapper).
export default function Logomark({
  className,
}: {
  className?: string
}) {
  return (
    <img
      className={className ? `logomark ${className}` : 'logomark'}
      src="/hero-lanyard/logo-tj.svg"
      alt="TJ"
      width={72}
      height={72}
      draggable={false}
    />
  )
}