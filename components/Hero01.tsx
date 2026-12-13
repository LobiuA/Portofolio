// components/Hero01.tsx
// Chapter (01): broadcast control-room hero. Giant JIDAN typography (League Gothic,
// difference blend) sits behind the WebGL2 lanyard; the copy from content/hero.json
// (kicker, role, lede, CTAs, stats) is reframed around it without wording changes.
// First paint is text + a static 2D ID card; the WebGL layer never gates it.
'use client'

import { useCallback, useState, useSyncExternalStore } from 'react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import type { LanyardProps } from '@/components/Lanyard'
import { siteData } from '@/lib/content'

const Lanyard = dynamic(() => import('@/components/Lanyard'), { ssr: false })

// The frozen design splits the display name into a white half and a red half.
const NAME_SPLIT = 2

// WebGL2 availability is a static client capability; the server render never has it,
// so the first paint (and the LCP candidate) never waits for the WebGL layer.
let webgl2Support: boolean | null = null
function detectWebgl2(): boolean {
  if (webgl2Support === null) {
    webgl2Support =
      typeof window !== 'undefined' &&
      typeof window.WebGL2RenderingContext !== 'undefined'
  }
  return webgl2Support
}
const noopSubscribe = () => () => {}

// Locked badge composition from the Owner's hero reference (hero-preview-reference.html):
// locked props cardSize/cardPosition/clipFinish/strapColor/strapText plus the card design.
const BADGE: Partial<LanyardProps> = {
  background: 'Image',
  backgroundColor: '#061211',
  backgroundColor2: '#160705',
  backgroundImage: { src: '/hero-lanyard/card-bg-b-aluminum.jpg' },
  backgroundHeight: { src: '/hero-lanyard/card-bg-b-aluminum-height.png' },
  imageOverlay: 0.0,
  showPhoto: true,
  photoSource: 'Image',
  photo: { src: '/hero-lanyard/face-centered.jpg' },
  photoStyle: 'Color',
  company: 'Lanyard Portfolio',
  topRight: '2026',
  tag: 'OPEN FOR PROJECTS',
  name: 'Jidan',
  role: 'BROADCAST ENGINEER',
  footer: 'TRI MUHAMMAD JIDAN',
  backText: 'BROADCAST ENGINEER · LIVE ESPORTS PRODUCTION',
  textColor: '#FFFFFF',
  accentColor: '#FF2A2A',
  tagTextColor: '#FFFFFF',
  edgeColor: '#1A1E1D',
  strapColor: '#FF1212',
  strapText: 'JIDAN',
  strapTextColor: '#FFFFFF',
  clipFinish: 'Black',
  cardSize: 53.5,
  cardPosition: 48.0,
  anchorX: 50,
  gravity: 1,
  damping: 0.35,
  pullRange: 0.65,
  idleMotion: true,
  dropIn: false,
  lightAngle: -35,
  lightIntensity: 1.05,
  gloss: 0.72,
  cardTone: 'Filmic',
  shadow: true,
  shadowOpacity: 0.42,
}

export default function Hero01() {
  const hero = siteData.hero
  const [cardReady, setCardReady] = useState(false)

  // Reduced motion is handled inside Lanyard (static single frame, no loop).
  const webgl2 = useSyncExternalStore(noopSubscribe, detectWebgl2, () => false)

  const onFirstFrame = useCallback(() => setCardReady(true), [])

  const name = hero.nameLines[0] ?? ''
  const nameWhite = name.slice(0, NAME_SPLIT)
  const nameRed = name.slice(NAME_SPLIT)

  return (
    <section className="h01" id="top">
      <div className="h01-bg" aria-hidden="true">
        <Image
          src="/hero-lanyard/bg.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          style={{ objectFit: 'cover', objectPosition: '50% 18%' }}
        />
      </div>

      <h1 className="h01-name" aria-label={name}>
        <span className="h01-name-white" aria-hidden="true">{nameWhite}</span>
        <span className="h01-name-red" aria-hidden="true">{nameRed}</span>
      </h1>

      <div className="h01-lanyard">
        <div className={`h01-fallback${cardReady ? ' gone' : ''}`} aria-hidden="true">
          <div className="h01-fb-strap">
            <span>JIDAN</span>
            <span>JIDAN</span>
          </div>
          <div className="h01-fb-clip" />
          <div className="h01-fb-card">
            <Image
              src="/hero-lanyard/card-bg-b-aluminum.jpg"
              alt=""
              fill
              priority
              sizes="(max-width: 639px) 49vw, (max-width: 1023px) 34vw, 300px"
              className="h01-fb-card-bg"
            />
            <div className="h01-fb-head">
              <span>Lanyard Portfolio</span>
              <span>2026</span>
            </div>
            <div className="h01-fb-photo">
              <Image
                src="/hero-lanyard/face-centered.jpg"
                alt=""
                fill
                sizes="(max-width: 1023px) 45vw, 300px"
                style={{ objectFit: 'cover', objectPosition: 'top center' }}
              />
            </div>
            <div className="h01-fb-body">
              <span className="h01-fb-tag">OPEN FOR PROJECTS</span>
              <span className="h01-fb-name">Jidan</span>
              <span className="h01-fb-role">BROADCAST ENGINEER</span>
            </div>
            <div className="h01-fb-foot">
              <span>TRI MUHAMMAD JIDAN</span>
              <span className="h01-fb-barcode" />
            </div>
          </div>
        </div>
        {webgl2 && <Lanyard {...BADGE} onFirstFrame={onFirstFrame} />}
      </div>

      <div className="h01-copy">
        <div className="h01-kicker">
          <span className="kicker-no">(01)</span>
          <span>{hero.kicker}</span>
        </div>

        <div className="h01-flag" aria-hidden="true">
          <span className="h01-flag-ico">
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" />
              <ellipse cx="12" cy="12" rx="4" ry="9" />
              <path d="M3.5 9.5h17M3.5 14.5h17" />
            </svg>
          </span>
          <span className="h01-flag-txt">
            <b>BASED IN JAKARTA,</b>
            <s>WORKING GLOBALLY</s>
          </span>
        </div>

        <p className="h01-role">
          {hero.role.pre}
          {hero.role.accent}
          {hero.role.post}
        </p>
        <p className="h01-lede">{hero.lede}</p>

        <div className="h01-flag-compact">BASED IN JAKARTA · WORKING GLOBALLY</div>
      </div>
    </section>
  )
}