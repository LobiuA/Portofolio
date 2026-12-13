// components/Services04.tsx
// (04) Services: sticky title on the left, a big list on the right. The active service
// (hover, focus, or the row crossing the middle of the screen) lights up with corner
// brackets and shows its symbol card.
'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { img } from '@/lib/content'

const SERVICES = [
  { name: 'Technical Direction', line: 'Calling the show: switching, cue calls and signal checks.', card: 'services/svc-technical-direction' },
  { name: 'vMix & Live Switching', line: 'vMix builds, multi-camera switching and remote consulting.', card: 'services/svc-live-switching' },
  { name: 'CG & Broadcast Graphics', line: 'Live lower thirds, scorebugs and data-driven graphics.', card: 'services/svc-broadcast-graphics' },
  { name: 'Replay & Highlights', line: 'Instant replays, highlight packages and replay direction.', card: 'services/svc-replay' },
  { name: 'In-game Director & Observer', line: 'In-game camera direction and observer feeds.', card: 'services/svc-director-observer' },
]

export default function Services04() {
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLOListElement>(null)
  const hovering = useRef(false)

  // scroll drives the active row unless the pointer is choosing one
  useEffect(() => {
    const rows = listRef.current?.querySelectorAll<HTMLElement>('.s04-item')
    if (!rows) return
    const io = new IntersectionObserver(
      (entries) => {
        if (hovering.current) return
        const hit = entries.filter((e) => e.isIntersecting)
        if (hit.length) setActive(Number((hit[0].target as HTMLElement).dataset.i))
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    rows.forEach((r) => io.observe(r))
    return () => io.disconnect()
  }, [])

  return (
    <section className="s04 wrap" id="services">
      {/* old anchor kept so existing #capabilities links still land here */}
      <span id="capabilities" aria-hidden="true" className="s04-anchor" />
      <div className="s04-side">
        <div className="kicker"><span className="kicker-no">(04)</span>Services</div>
        <h2 className="s04-title">Services</h2>
        <p className="s04-sub">Five seats I run on a live show. Most productions use several of them.</p>
      </div>

      <ol
        className="s04-list"
        ref={listRef}
        onMouseEnter={() => (hovering.current = true)}
        onMouseLeave={() => (hovering.current = false)}
      >
        {SERVICES.map((s, i) => (
          <li
            key={s.name}
            data-i={i}
            className={`s04-item${i === active ? ' is-active' : ''}`}
            onMouseEnter={() => setActive(i)}
          >
            <button type="button" className="s04-name" onFocus={() => setActive(i)} onClick={() => setActive(i)} aria-pressed={i === active}>
              <span className="s04-corners" aria-hidden="true" />
              {s.name}
            </button>
            <p className="s04-line">{s.line}</p>
            <span className="s04-thumb" aria-hidden="true">
              <Image src={img(s.card)} alt="" fill sizes="96px" style={{ objectFit: 'cover' }} />
            </span>
          </li>
        ))}
      </ol>

      <div className="s04-cards" aria-hidden="true">
        {SERVICES.map((s, i) => (
          <span key={s.card} className={`s04-card${i === active ? ' is-active' : ''}`}>
            <Image src={img(s.card)} alt="" fill sizes="280px" style={{ objectFit: 'cover' }} />
          </span>
        ))}
      </div>
    </section>
  )
}
