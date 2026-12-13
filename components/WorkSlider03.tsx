// components/WorkSlider03.tsx
'use client'

import { useRef, useLayoutEffect, useState } from 'react'
import Image from 'next/image'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Draggable } from 'gsap/Draggable'
import { InertiaPlugin } from 'gsap/InertiaPlugin'
import { siteData, img, blur } from '@/lib/content'
import { WORK_BRANDS } from '@/lib/logos'
import { usePortfolio } from '@/components/PortfolioChrome'

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, Draggable, InertiaPlugin)
}

export default function WorkSlider03() {
  const events = siteData.work.events
  const { openLightbox } = usePortfolio()
  const sectionRef = useRef<HTMLElement>(null)
  const galleryRef = useRef<HTMLDivElement>(null)
  const [counter, setCounter] = useState('01')
  const total = events.length.toString().padStart(2, '0')
  const draggingRef = useRef(false)

  useLayoutEffect(() => {
    if (!sectionRef.current || !galleryRef.current || events.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const gallery = galleryRef.current
    const wrap = gallery.parentElement!

    const ctx = gsap.context(() => {
      const updateCounter = function (this: Draggable) {
        const item = gallery.querySelector('.w03-item') as HTMLElement | null
        if (!item) return
        const itemW = item.offsetWidth + parseFloat(getComputedStyle(gallery).gap || '0')
        const idx = Math.round(Math.abs(this.x) / itemW)
        setCounter(Math.min(idx + 1, events.length).toString().padStart(2, '0'))
      }

      const getBounds = () => ({
        minX: Math.min(0, wrap.clientWidth - gallery.scrollWidth),
        maxX: 0,
      })

      const [drag] = Draggable.create(gallery, {
        type: 'x',
        inertia: true,
        bounds: getBounds(),
        edgeResistance: 0.65,
        cursor: 'grab',
        activeCursor: 'grabbing',
        allowNativeTouchScrolling: false,
        onDragStart: () => { draggingRef.current = true },
        onDrag: updateCounter,
        onThrowUpdate: updateCounter,
        onDragEnd: () => {
          // click fires after dragend on the same tick — clear next frame
          requestAnimationFrame(() => { draggingRef.current = false })
        },
      })

      const onResize = () => drag.applyBounds(getBounds())
      window.addEventListener('resize', onResize)
      return () => window.removeEventListener('resize', onResize)
    }, sectionRef.current)

    return () => ctx.revert()
  }, [events.length])

  if (events.length === 0) return null

  return (
    <section className="w03" id="work" ref={sectionRef}>
      {/* anchor alias: hero CTA "Watch showreel" (frozen in hero.json) lands here */}
      <span id="showreel" aria-hidden="true" style={{ position: 'absolute', top: 0 }} />
      <div className="wrap w03-head">
        <div className="kicker"><span className="kicker-no">(03)</span>Selected Work</div>
        <div className="w03-head-meta">
          <span className="w03-hint">Drag to explore</span>
          <span className="w03-counter">{counter} / {total}</span>
        </div>
      </div>

      <div className="w03-gallery-wrap">
        <div className="w03-gallery" ref={galleryRef}>
          {events.map((ev, idx) => (
            <div
              key={ev.event}
              className="w03-item"
              onClick={() => { if (!draggingRef.current) openLightbox(ev.event) }}
              role="button"
              tabIndex={0}
              aria-label={`Open ${ev.title} gallery. Role: ${ev.role}${ev.credits?.organizer ? `. Organizer: ${ev.credits.organizer}` : ''}${ev.credits?.tier ? `. Tier: ${ev.credits.tier}` : ''}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') openLightbox(ev.event)
              }}
            >
              <div className="w03-cover">
                {ev.images?.some((im) => Boolean(im.href)) && (
                  <span className="w03-vod-badge">▶ VOD</span>
                )}
                <Image
                  src={img(ev.cover)}
                  alt={ev.title}
                  fill
                  sizes="(max-width: 768px) 85vw, 50vw"
                  style={{ objectFit: 'cover' }}
                  placeholder={blur(ev.cover) ? 'blur' : 'empty'}
                  blurDataURL={blur(ev.cover)}
                  priority={idx === 0}
                />
              </div>
              <div className="w03-cap">
                <div className="w03-cap-main">
                  <span className="w03-name">{ev.title}</span>
                  <span className="w03-year">{ev.year}</span>
                </div>
                <div className="w03-proof">
                  <span className="w03-role">{ev.role}</span>
                  {ev.credits && (ev.credits.organizer || ev.credits.tier) && (
                    <span className="w03-credits">
                      {[ev.credits.organizer, ev.credits.tier].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="wrap w03-brands" data-reveal>
        <div className="kicker w03-brands-label">Partners & Organizers</div>
        <div className="w03-brands-row">
          {WORK_BRANDS.map((lg) => (
            <div className="w03-brand" key={lg.name} title={lg.name}>
              <Image
                src={lg.src}
                alt={lg.name}
                width={160}
                height={48}
                style={{ objectFit: 'contain' }}
                className="w03-brand-img"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
