// components/Contact07.tsx
import { siteData } from '@/lib/content'
import WordReveal from '@/components/WordReveal'

export default function Contact07() {
  const { contact } = siteData
  const email = contact.links.find((l) => l.type === 'email')
  const socials = contact.links.filter((l) => l.type !== 'email')
  return (
    <section className="ct07 wrap" id="contact">
      <div className="kicker"><span className="kicker-no">(08)</span>{contact.kicker}</div>
      <div className="ct07-avail">{contact.availability}</div>
      <WordReveal as="h2" className="ct07-h" text={contact.heading.join(' ')} />
      <p className="ct07-sub">{contact.sub}</p>
      {email && (
        <a className="ct07-mail" href={email.href} aria-label={`Email ${email.val}`}>
          {email.val}
        </a>
      )}
      <div className="ct07-social">
        {socials.map((s) => (
          <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer">
            {s.lbl}
          </a>
        ))}
      </div>
    </section>
  )
}
