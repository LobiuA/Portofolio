// components/Manifesto02.tsx
// (03) About, laid out like the reference: one large statement, a hairline with a crosshair,
// then a badge on the left and the bio on the right. Copy comes from about.json unchanged;
// the second paragraph is split by sentence so its opener joins the statement.
import { siteData } from '@/lib/content'
import WordReveal from '@/components/WordReveal'

const stripTags = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&')

export default function Manifesto02() {
  const { about, hero } = siteData
  const sentences = stripTags(about.paras.slice(1).join(' ')).split(/(?<=\.)\s+/).filter(Boolean)
  const statement = [stripTags(about.paras[0]), sentences[0]].filter(Boolean).join(' ')
  const rest = sentences.slice(1)
  const half = Math.ceil(rest.length / 2)
  const bio = [rest.slice(0, half).join(' '), rest.slice(half).join(' ')].filter(Boolean)
  const years = hero.stats[0]

  return (
    <section className="m02" id="about">
      <div className="m02-in">
        <div className="kicker"><span className="kicker-no">(03)</span>About</div>
        <WordReveal as="blockquote" className="m02-statement" text={statement} />

        <div className="m02-rule" aria-hidden="true"><span /><i>+</i><span /></div>

        <div className="m02-lower">
          <div className="m02-badge" data-reveal>
            <span className="m02-badge-red">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <ellipse cx="12" cy="12" rx="4" ry="9" />
                <path d="M3.5 9.5h17M3.5 14.5h17" />
              </svg>
              <span>Est. 2019</span>
            </span>
            <span className="m02-badge-txt">
              {years ? `${years.n}${years.plus} ${years.label}.` : 'Based in Jakarta, working globally.'}
            </span>
          </div>

          <div className="m02-bio">
            {bio.map((p, i) => (
              <p key={i} data-reveal>{p}</p>
            ))}
            <a className="m02-connect" href="#contact" data-reveal>Let&rsquo;s connect</a>
          </div>
        </div>
      </div>
    </section>
  )
}
