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
  // Same first render on server and browser. CSS already shows the words under
  // reduced motion; the observer adds `in` when the heading scrolls into view.
  const [inView, setInView] = useState(false)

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
