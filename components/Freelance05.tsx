// components/Freelance05.tsx
'use client'

import Image from 'next/image'
import { siteData, img, blur } from '@/lib/content'
import { usePortfolio } from '@/components/PortfolioChrome'

export default function Freelance05() {
  const { freelance, ledger } = siteData
  const { openLightbox } = usePortfolio()
  return (
    <section className="f05 wrap" id="freelance">
      <div className="kicker">{freelance.kicker}</div>
      <div className="f05-intro" data-reveal>
        <h2>{freelance.heading}</h2>
        <p>{freelance.sub}</p>
      </div>
      <div className="f05-stats" data-reveal>
        {freelance.stats.map((s) => (
          <div className="m02-stat" key={s.label}>
            <span className="m02-num">{s.n}{s.plus}</span>
            <span className="m02-lbl">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="f05-grid">
        {freelance.clients.map((c) => (
          <button
            key={c.event}
            className="f05-card"
            data-reveal
            onClick={() => openLightbox(c.event)}
            aria-label={`Open ${c.name} gallery`}
          >
            <Image
              src={img(c.cover)}
              alt={c.name}
              fill
              sizes="(max-width: 700px) 100vw, 50vw"
              style={{ objectFit: 'cover' }}
              placeholder={blur(c.cover) ? 'blur' : 'empty'}
              blurDataURL={blur(c.cover)}
            />
            <span className="f05-card-overlay">
              <span className="f05-card-name">{c.name}</span>
              <span className="f05-card-role">{c.pin} · {c.loc}</span>
              <span className="f05-card-desc">{c.desc}</span>
            </span>
          </button>
        ))}
      </div>
      {freelance.testimonialLabel && (
        <div className="kicker f05-quotes-label" data-reveal>{freelance.testimonialLabel}</div>
      )}
      <div className="f05-quotes">
        {freelance.testimonial.map((t, i) => (
          <blockquote className="f05-quote" data-reveal key={i}>
            {t.quote}
            <small>
              {t.stars} · {t.cite}
            </small>
          </blockquote>
        ))}
      </div>
      <div className="f05-ledger" data-reveal>
        {ledger.rows.map((r) => (
          <div className="f05-row" key={r.idx}>
            <span className="f05-y">{r.idx}</span>
            <span>{r.title}</span>
            <span className="f05-meta">{r.meta}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
