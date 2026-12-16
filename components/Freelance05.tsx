// components/Freelance05.tsx
'use client'

import { useState, type KeyboardEvent } from 'react'
import Image from 'next/image'
import { siteData, img, blur } from '@/lib/content'
import { usePortfolio } from '@/components/PortfolioChrome'

export default function Freelance05() {
  const { freelance } = siteData
  const { openLightbox } = usePortfolio()
  return (
    <section className="f05 wrap" id="freelance">
      <div className="f05-top">
        <div className="f05-head">
          <div className="kicker"><span className="kicker-no">(07)</span>{freelance.kicker}</div>
          <h2 className="f05-title">{freelance.kicker.split(' · ')[0]}</h2>
        </div>
        <div className="f05-main">
          <div className="f05-intro" data-reveal>
            <h3>{freelance.heading}</h3>
            <p>{freelance.sub}</p>
          </div>
          <div className="f05-list">
            {freelance.clients.map((c) => (
              <button
                key={c.event}
                type="button"
                className="f05-client"
                data-reveal
                onClick={() => openLightbox(c.event)}
                aria-label={`Open ${c.name} gallery`}
              >
                <span className="f05-oval">
                  <Image
                    src={img(c.cover)}
                    alt=""
                    fill
                    sizes="(max-width: 700px) 132px, 157px"
                    style={{ objectFit: 'cover' }}
                    placeholder={blur(c.cover) ? 'blur' : 'empty'}
                    blurDataURL={blur(c.cover)}
                  />
                </span>
                <span className="f05-id">
                  <span className="f05-name">{c.name}</span>
                  <span className="f05-role">{c.pin} · {c.loc}</span>
                </span>
                <span className="f05-desc">{c.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <dl className="f05-stats" data-reveal>
        {freelance.stats.map((s) => (
          <div className="f05-stat" key={s.label}>
            <dt>{s.label}</dt>
            <dd>{s.n}{s.plus}</dd>
          </div>
        ))}
      </dl>
      <Testimonials label={freelance.testimonialLabel} items={freelance.testimonial} />
    </section>
  )
}

const pad = (n: number) => String(n).padStart(2, '0')

// explicit type: an empty list in the JSON would otherwise be typed never[] and fail the build
type Testimonial = { quote: string; stars: string; cite: string }

function Testimonials({ label, items }: { label: string; items: Testimonial[] }) {
  const [active, setActive] = useState(0)
  // false until the first switch: the first quote shows without animation or announcement
  const [changed, setChanged] = useState(false)
  if (items.length === 0) return null

  const many = items.length > 1
  const last = items.length - 1
  const t = items[active]

  const go = (i: number) => {
    if (i < 0 || i > last || i === active) return
    setActive(i)
    setChanged(true)
  }
  // handled on the control wrappers only, so arrow keys elsewhere keep their default
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    go(active + (e.key === 'ArrowRight' ? 1 : -1))
  }

  return (
    <section className="f05t" aria-labelledby={label ? 'f05t-label' : undefined}>
      {label && (
        <div className="kicker f05t-label" id="f05t-label" data-reveal>{label}</div>
      )}
      <div className={many ? 'f05t-body' : undefined}>
        {many && (
          <>
            <p className="f05t-index">
              <span className="f05t-now">{pad(active + 1)}</span>
              <span className="f05t-total">/ {pad(items.length)}</span>
            </p>
            <div className="f05t-tabs" onKeyDown={onKeyDown}>
              {items.map((item, i) => (
                <button
                  key={item.cite}
                  type="button"
                  className="f05t-tab"
                  aria-current={i === active ? 'true' : undefined}
                  aria-controls="f05t-panel"
                  onClick={() => go(i)}
                >
                  {pad(i + 1)}
                </button>
              ))}
            </div>
            {/* aria-disabled, not disabled: focus stays on the button at either end */}
            <div className="f05t-arrows" onKeyDown={onKeyDown}>
              <button
                type="button"
                className="f05t-arrow"
                aria-label="Previous testimonial"
                aria-controls="f05t-panel"
                aria-disabled={active === 0}
                onClick={() => go(active - 1)}
              >
                <Arrow d="M467 44H356L45 355L355 666H466L196 396H755V314H198Z" />
              </button>
              <button
                type="button"
                className="f05t-arrow"
                aria-label="Next testimonial"
                aria-controls="f05t-panel"
                aria-disabled={active === last}
                onClick={() => go(active + 1)}
              >
                <Arrow d="M333 44 602 314H45V396H604L334 666H445L755 355L444 44Z" />
              </button>
            </div>
          </>
        )}
        <div className="f05t-panel" id="f05t-panel">
          <blockquote key={active} className={changed ? 'f05t-quote is-swap' : 'f05t-quote'}>
            <p>{t.quote}</p>
            <footer>
              <span className="f05t-stars">{t.stars}</span>
              <cite>{t.cite}</cite>
            </footer>
          </blockquote>
        </div>
      </div>
      {many && (
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {changed ? `${pad(active + 1)} / ${pad(items.length)} · ${t.cite}` : ''}
        </p>
      )}
    </section>
  )
}

// Geist U+2190 / U+2192 outlines (OFL), inline because the Google Fonts subsets of Geist omit both glyphs.
// viewBox is one em, so the button's font-size is the glyph size.
function Arrow({ d }: { d: string }) {
  return (
    <svg width="1em" height="1em" viewBox="-100 -855 1000 1000" fill="currentColor" aria-hidden="true">
      <path d={d} transform="scale(1 -1)" />
    </svg>
  )
}
