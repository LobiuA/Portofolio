// components/SiteFooter.tsx
import { siteData } from '@/lib/content'
import { NAV_LINKS } from '@/lib/nav'

export default function SiteFooter() {
  const { footer } = siteData
  return (
    <footer className="sf">
      <div className="sf-top">
        <nav className="sf-nav" aria-label="Footer">
          {NAV_LINKS.map((n) => (
            <a key={n.href} href={n.href}>
              {n.label}
            </a>
          ))}
        </nav>
        <p className="sf-copy">{footer.left}</p>
      </div>
      <div className="sf-wm" aria-hidden="true">
        JIDAN
      </div>
    </footer>
  )
}
