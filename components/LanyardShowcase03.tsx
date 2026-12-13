// components/LanyardShowcase03.tsx
// Selected Work as an exhibition of hanging lanyard ID cards. Click a card to open its
// detail panel (role, scope, job desk, credits); the panel hands off to the shared
// Lightbox for the photo set.
'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { siteData, img, blur } from '@/lib/content'
import { usePortfolio } from '@/components/PortfolioChrome'
import detailsJson from '@/content/event-details.json'

interface Detail {
  draft?: boolean
  scope?: string
  jobDesk?: string[]
  tools?: string[]
}
const DETAILS = detailsJson.events as Record<string, Detail>

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger)

// Desktop only: the rail pins and vertical scrolling drives it sideways. Phones keep a native swipe rail.
const PIN_QUERY = '(min-width: 801px) and (prefers-reduced-motion: no-preference)'

type Card =
  | { kind: 'event'; id: string; no: string; ev: (typeof siteData.work.events)[number] }
  | { kind: 'ledger'; id: string; no: string; title: string; meta: string }

export default function LanyardShowcase03() {
  const { events } = siteData.work
  const ledgerRows = siteData.ledger.rows
  const { openLightbox } = usePortfolio()
  const railRef = useRef<HTMLDivElement>(null)
  const pinRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState<Card | null>(null)

  const cards = useMemo<Card[]>(() => {
    const ev: Card[] = events.map((e) => ({ kind: 'event', id: e.event, no: '', ev: e }))
    const extra: Card[] = ledgerRows.map((r) => ({ kind: 'ledger', id: `ledger-${r.idx}`, no: '', title: r.title, meta: r.meta }))
    return [...ev, ...extra].map((c, i) => ({ ...c, no: String(i + 1).padStart(2, '0') }))
  }, [events, ledgerRows])

  // panel: Escape closes, page scroll locked while open
  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  // pinned scroll: page scroll drives the rail sideways. Rebuilt when the filter changes the card count.
  useLayoutEffect(() => {
    const rail = railRef.current
    const pin = pinRef.current
    if (!rail || !pin) return
    const mm = gsap.matchMedia()
    mm.add(PIN_QUERY, () => {
      const distance = () => Math.max(0, rail.scrollWidth - rail.clientWidth)
      if (distance() < 40) return
      rail.classList.add('is-pinned')
      rail.scrollLeft = 0
      const tween = gsap.to(rail, {
        scrollLeft: distance,
        ease: 'none',
        scrollTrigger: {
          trigger: pin,
          start: 'top 64px',
          end: () => `+=${Math.round(distance() * 0.6)}`, // rail moves ~1.6x faster than the page
          pin: true,
          scrub: 0.4,
          invalidateOnRefresh: true,
        },
      })
      return () => {
        tween.scrollTrigger?.kill()
        tween.kill()
        rail.classList.remove('is-pinned')
      }
    })
    return () => mm.revert()
  }, [cards.length])

  const scrollRail = (dir: number) => {
    const rail = railRef.current
    if (!rail) return
    const card = rail.querySelector<HTMLElement>('.l03-item')
    const step = dir * ((card?.offsetWidth ?? 260) + 28) * 2
    // when pinned, the page scroll owns the rail position
    if (rail.classList.contains('is-pinned')) window.scrollBy({ top: Math.round(step * 0.6), behavior: 'smooth' })
    else rail.scrollBy({ left: step, behavior: 'smooth' })
  }

  if (events.length === 0) return null

  return (
    <section className="l03" id="work">
      {/* anchor alias: hero CTA "Watch showreel" (frozen in hero.json) lands here */}
      <span id="showreel" aria-hidden="true" style={{ position: 'absolute', top: 0 }} />
      <div className="wrap l03-head">
        <div>
          <div className="kicker"><span className="kicker-no">(05)</span>Selected Work</div>
          <h2 className="l03-title">{siteData.work.heading}</h2>
        </div>
        <div className="l03-head-meta">
          <div className="l03-arrows">
            <button type="button" aria-label="Scroll left" onClick={() => scrollRail(-1)}>‹</button>
            <button type="button" aria-label="Scroll right" onClick={() => scrollRail(1)}>›</button>
          </div>
        </div>
      </div>

      <div className="l03-pin" ref={pinRef}>
      <div className="l03-stage">
        <div className="l03-bar" aria-hidden="true" />
        <div className="l03-rail" ref={railRef}>
          {cards.length === 0 && <p className="l03-empty">No events match this filter.</p>}
          {cards.map((c, i) => (
            <div className="l03-item" key={c.id} style={{ ['--i' as string]: i % 5 }}>
              <span className="l03-strap" aria-hidden="true"><span>JIDAN</span></span>
              <span className="l03-clip" aria-hidden="true" />
              <button
                type="button"
                className={`l03-card${c.kind === 'ledger' ? ' l03-card--ledger' : ''}`}
                onClick={() => setOpen(c)}
                aria-haspopup="dialog"
                aria-label={c.kind === 'event' ? `${c.ev.title}. ${c.ev.role}. Open details` : `${c.title}. Open details`}
              >
                <span className="l03-hole" aria-hidden="true" />
                <span className="l03-card-top">
                  <span className="l03-brand">Pass {c.no}</span>
                  <span className="l03-yr">{(c.kind === 'event' ? c.ev.year : c.meta).match(/\d{4}/)?.[0] ?? ''}</span>
                </span>
                {c.kind === 'event' ? (
                  <span className="l03-photo">
                    <Image
                      src={img(c.ev.cover)}
                      alt=""
                      fill
                      sizes="260px"
                      style={{ objectFit: 'cover' }}
                      placeholder={blur(c.ev.cover) ? 'blur' : 'empty'}
                      blurDataURL={blur(c.ev.cover)}
                    />
                    {c.ev.images.some((im) => Boolean(im.href)) && <span className="l03-vod">▶ VOD</span>}
                  </span>
                ) : (
                  <span className="l03-photo l03-photo--blank"><span>ALSO CREWED</span></span>
                )}
                <span className="l03-body">
                  <span className="l03-role">{c.kind === 'event' ? c.ev.role : 'Crew'}</span>
                  <span className="l03-name">{c.kind === 'event' ? c.ev.title : c.title}</span>
                  <span className="l03-year">{c.kind === 'event' ? c.ev.year : c.meta}</span>
                </span>
                <span className="l03-foot">
                  <span>{c.kind === 'event' ? (c.ev.credits?.organizer ?? (c.ev as { employer?: string }).employer ?? 'Live production') : 'Live production'}</span>
                  <span className="l03-barcode" />
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>

      </div>

      {/* portal: transformed ancestors (smooth scroll, swaying cards) would trap a fixed overlay */}
      {open && createPortal(
        <DetailPanel card={open} onClose={() => setOpen(null)} onGallery={(id) => { setOpen(null); openLightbox(id) }} />,
        document.body,
      )}
    </section>
  )
}

function DetailPanel({ card, onClose, onGallery }: { card: Card; onClose: () => void; onGallery: (id: string) => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => closeRef.current?.focus(), [])

  const ev = card.kind === 'event' ? card.ev : null
  const d: Detail = DETAILS[card.id] ?? {}
  const vod = ev?.images.find((im) => im.href)?.href
  const employer = (ev as { employer?: string } | null)?.employer
  const facts: [string, string | undefined][] = ev
    ? [
        ['Year', ev.year],
        ['Organizer', ev.credits?.organizer],
        ['Employer', employer],
        ['Platform', ev.credits?.platform],
        ['Tier', ev.credits?.tier],
      ]
    : [['Notes', card.kind === 'ledger' ? card.meta : undefined]]

  return (
    <div
      className="l03-panel-bg"
      role="dialog"
      aria-modal="true"
      aria-label={ev ? ev.title : card.kind === 'ledger' ? card.title : ''}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="l03-panel">
        <button ref={closeRef} type="button" className="l03-panel-close" aria-label="Close" onClick={onClose}>✕</button>
        <div className="l03-panel-media">
          {ev ? (
            <Image src={img(ev.cover)} alt={ev.title} fill sizes="(max-width: 800px) 100vw, 45vw" style={{ objectFit: 'cover' }}
              placeholder={blur(ev.cover) ? 'blur' : 'empty'} blurDataURL={blur(ev.cover)} />
          ) : (
            <span className="l03-photo--blank"><span>ALSO CREWED</span></span>
          )}
        </div>
        <div className="l03-panel-body">
          <div className="l03-panel-kicker">
            PASS · {card.no}
            {d.draft && <span className="l03-draft" title="Placeholder text, to be confirmed">DRAFT</span>}
          </div>
          <h3 className="l03-panel-title">{ev ? ev.title : card.kind === 'ledger' ? card.title : ''}</h3>
          <div className="l03-panel-role">{ev ? ev.role : 'Crew'}</div>

          <dl className="l03-facts">
            {facts.filter(([, v]) => v && v !== '—').map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>

          {d.scope && (
            <>
              <h4 className="l03-sub">Job scope</h4>
              <p className="l03-scope">{d.scope}</p>
            </>
          )}
          {d.jobDesk && d.jobDesk.length > 0 ? (
            <>
              <h4 className="l03-sub">Job desk</h4>
              <ul className="l03-desk">{d.jobDesk.map((t) => <li key={t}>{t}</li>)}</ul>
            </>
          ) : (
            <p className="l03-scope l03-muted">Role details coming soon.</p>
          )}
          {d.tools && d.tools.length > 0 && (
            <div className="l03-tools">{d.tools.map((t) => <span key={t}>{t}</span>)}</div>
          )}

          <div className="l03-actions">
            {ev && ev.images.length > 0 && (
              <button type="button" className="l03-btn" onClick={() => onGallery(ev.event)}>
                Open gallery ({ev.images.length})
              </button>
            )}
            {vod && (
              <a className="l03-btn l03-btn--ghost" href={vod} target="_blank" rel="noopener noreferrer">▶ Watch broadcast ↗</a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
