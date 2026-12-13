// components/Clients06.tsx
// (06) Clients: bento grid of mono logo tiles. A tile turns tally red on hover and its
// logo goes black. Two featured tiles (2x2) anchor the grid; the last tile is the CTA.
import Image from 'next/image'

type Client = {
  name: string
  tag: string
  logo?: string // white-on-transparent PNG in /public/logos/mono
  big?: boolean
}

const CLIENTS: Client[] = [
  { name: 'Riot Games', tag: 'Publisher · VCT', logo: '/logos/mono/riot-games.png', big: true },
  { name: 'Garena', tag: 'Publisher · FFWS', logo: '/logos/mono/garena.png' },
  { name: 'Moonton', tag: 'Publisher · MLBB', logo: '/logos/mono/moonton.png' },
  { name: 'ONE Esports', tag: 'Organizer · MPLI', logo: '/logos/mono/one-esports.png' },
  { name: 'PUBG Mobile', tag: 'Publisher · PMPL', logo: '/logos/mono/pubg-mobile.png' },
  { name: 'One Up', tag: 'Organizer · Jakarta', logo: '/logos/mono/one-up.png' },
  { name: 'Predator League', tag: 'Organizer · APAC', logo: '/logos/mono/predator-league.png' },
  { name: 'Chris Love Productions', tag: 'Client · USA', logo: '/logos/mono/chris-love.png', big: true },
  { name: 'Ligagame Esports', tag: 'Production · ID', logo: '/logos/mono/ligagame.png' },
  { name: 'Tachartas Sports', tag: 'Client · UK', logo: '/logos/mono/tachartas.png' },
  { name: 'Tuyen News TV', tag: 'Client · USA' },
]

export default function Clients06() {
  return (
    <section className="c06" id="clients">
      <header className="c06-head wrap">
        <div className="kicker"><span className="kicker-no">(06)</span>Clients</div>
        <h2 className="c06-title">Clients</h2>
        <p className="c06-sub">Publishers, organizers and studios I have run shows for, at home and abroad.</p>
      </header>

      <ul className="c06-grid">
        {CLIENTS.map((c, i) => (
          <li key={c.name} className={`c06-tile${c.big ? ' is-big' : ''}`}>
            <div className="c06-top">
              <span className="c06-name">{c.name}</span>
              <span className="c06-no">{String(i + 1).padStart(2, '0')}</span>
            </div>
            <div className="c06-logo">
              {c.logo ? (
                <Image src={c.logo} alt={c.name} fill sizes={c.big ? '(max-width: 800px) 90vw, 40vw' : '(max-width: 800px) 45vw, 20vw'} style={{ objectFit: 'contain' }} />
              ) : (
                <span className="c06-wordmark">{c.name}</span>
              )}
            </div>
            <span className="c06-tag">{c.tag}</span>
          </li>
        ))}
        <li className="c06-tile c06-cta">
          <a href="#contact" className="c06-cta-link">
            <span className="c06-cta-label">+ (Your show)</span>
            <span className="c06-cta-title">Let&rsquo;s put yours on air</span>
            <span className="c06-cta-arrow" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M7 17 17 7M8 7h9v9" /></svg>
            </span>
          </a>
        </li>
      </ul>
    </section>
  )
}
