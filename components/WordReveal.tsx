// components/WordReveal.tsx
'use client'

import { useEffect, useRef, useState, type ElementType } from 'react'
import { splitWords } from '@/lib/split-words'

export default function WordReveal({
  text,
  as,
  className = '',
}: {
  text: string
  as?: ElementType
  className?: string
}) {
  const Tag = (as ?? 'p') as ElementType
  const ref = useRef<HTMLElement>(null)
  const [inView, setInView] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )

  useEffect(() => {
    if (inView) return
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true)
          io.disconnect()
        }
      },
      { threshold: 0.25 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [inView])

  return (
    <Tag ref={ref} className={`word-reveal${inView ? ' in' : ''} ${className}`.trim()}>
      {splitWords(text).map((w, i) => (
        <span key={i}>
          <span className="word-reveal-w" style={{ transitionDelay: `${i * 40}ms` }}>
            {w}
          </span>{' '}
        </span>
      ))}
    </Tag>
  )
}
