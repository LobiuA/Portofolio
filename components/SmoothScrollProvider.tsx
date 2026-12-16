// Native browser scrolling for all inputs (touchpad vs precision wheel cannot be
// reliably distinguished across OS/drivers). Anchor links continue to work natively.
'use client'

import type { ReactNode } from 'react'

interface SmoothScrollProps {
  smoothness?: number
  wheelSpeed?: number
  children: ReactNode
}

export default function SmoothScrollProvider({ children }: SmoothScrollProps) {
  return <>{children}</>
}
