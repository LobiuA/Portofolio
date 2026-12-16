// components/AboutWall02.tsx
// (02) About opener: giant headline with photo pills, then a 5-column photo wall whose
// columns drift at different speeds while the headline stays pinned underneath.
'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import Image from 'next/image'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { img } from '@/lib/content'
import wall from '@/content/about-wall.json'

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger)

type Photo = (typeof wall.photos)[number]
const byKey = Object.fromEntries(wall.photos.map((p) => [p.src.replace('about/', ''), p])) as Record<string, Photo>
const bakedImg = (src: string) => `/work/about/performance/${src.replace(/^about\//, '')}.jpg`

// Hand-ordered so neighbours mix control room, hardware, stage and crew.
const COLUMNS: string[][] = [
  ['stage-01-arena-truss', 'hw-01-atem-rohub', 'work-05-operator-overview', 'cred-02-crew-trophy', 'stage-06-screens-dark'],
  ['hero-03-controlroom-ffws', 'tex-01-cable-bundle', 'crew-01-group-realme', 'hw-04-operator-desk', 'stage-03-spotlight-bw', 'work-07-crew-desks'],
  ['hero-01-controlroom-wall', 'work-01-operator-hoodie', 'stage-02-predator-arena', 'cred-01-prod-team', 'work-02-obs-drone'],
  ['work-06-crew-focus', 'venue-01-victory-booth', 'hw-03-broadcast-rack', 'stage-04-crowd-wide', 'cred-03-crew-three', 'portrait-01-tattoo'],
  ['hero-02-controlroom-panel', 'hw-02-waveform-monitor', 'work-04-controlroom-mall', 'work-03-controlroom-row'],
]
// extra upward travel per column over the section, in px: uneven speeds read as depth
const DRIFT = [260, 90, 170, 60, 300]
// staggered column starts, in column widths (matches the CSS margin-top: 0 / 24vw / 10vw on a 24.5vw column)
const START = [0, 0.98, 0.41, 0.98, 0]

// Deal photos row by row from the curated order, each into the currently shortest column,
// so the columns keep the mix but end at roughly the same height.
// Tiles are cropped to tall-ish frames (height / width) like the reference wall, instead of the
// photos' own mostly-landscape shapes, so the wall reads dense with no short strips.
const FRAMES = [1.25, 1.05, 1.4, 1.15, 1.3]

const LAYOUT: { k: string; ratio: number }[][] = (() => {
  const order: string[] = []
  for (let r = 0; r < Math.max(...COLUMNS.map((c) => c.length)); r++) COLUMNS.forEach((c) => c[r] && order.push(c[r]))
  const cols: { k: string; ratio: number }[][] = COLUMNS.map(() => [])
  const h = [...START]
  order.forEach((k, n) => {
    const ratio = FRAMES[n % FRAMES.length]
    const i = h.indexOf(Math.min(...h))
    cols[i].push({ k, ratio })
    h[i] += ratio + 0.03
  })
  // spread each column's shortfall over its tiles so every column ends level
  const target = Math.max(...h)
  cols.forEach((col, i) => {
    const extra = (target - h[i]) / col.length
    col.forEach((t) => (t.ratio += extra))
  })
  return cols
})()

function Pill({ k }: { k: string }) {
  const p = byKey[k]
  return (
    <span className="a02-pill" aria-hidden="true">
      <Image src={bakedImg(p.src)} alt="" fill sizes="220px" style={{ objectFit: 'cover' }} />
    </span>
  )
}

function WallPhoto({ k, ratio }: { k: string; ratio: number }) {
  const p = byKey[k]
  const [hovered, setHovered] = useState(false)

  const onEnter = () => {
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      setHovered(true)
    }
  }

  return (
    <figure
      className="a02-photo"
      style={{ aspectRatio: `1 / ${ratio}` }}
      onMouseEnter={onEnter}
      onMouseLeave={() => setHovered(false)}
    >
      <Image
        src={bakedImg(p.src)}
        alt={p.alt}
        fill
        sizes="(max-width: 800px) 46vw, 25vw"
        style={{ objectFit: 'cover' }}
      />
      {hovered && (
        <Image
          src={img(p.src)}
          alt=""
          aria-hidden="true"
          fill
          sizes="(max-width: 800px) 46vw, 25vw"
          className="a02-photo-orig"
          style={{ objectFit: 'cover' }}
        />
      )}
    </figure>
  )
}

export default function AboutWall02() {
  const wallRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = wallRef.current
    if (!el) return
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // fade the pinned headline as the wall slides over it, so it never peeks through the column gaps
      const head = el.previousElementSibling
      if (head) {
        gsap.to(head, {
          opacity: 0,
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 30%', end: 'top 2%', scrub: true },
        })
      }
      el.querySelectorAll<HTMLElement>('.a02-col').forEach((col, i) => {
        gsap.to(col, {
          y: -DRIFT[i],
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
        })
      })
    })
    return () => mm.revert()
  }, [])

  return (
    <section className="a02" id="floor" aria-labelledby="a02-title">
      <div className="a02-head">
        <div className="kicker a02-kicker"><span className="kicker-no">(02)</span>On the Floor</div>
        <h2 className="a02-title" id="a02-title">
          <span className="a02-line">Keeping the <Pill k="hw-02-waveform-monitor" /> show</span>
          <span className="a02-line">on <Pill k="work-01-operator-hoodie" /> air, live</span>
        </h2>
      </div>

      <div className="a02-wall" ref={wallRef}>
        <div className="a02-track">
          {LAYOUT.map((col, ci) => (
            <div className="a02-col" key={ci}>
              {col.map(({ k, ratio }) => (
                <WallPhoto key={k} k={k} ratio={ratio} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
