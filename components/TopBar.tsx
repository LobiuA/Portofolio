// components/TopBar.tsx
// Fixed header: CRT TJ mark left, red MENU capsule right (no full navbar —
// the frozen design keeps the top clean for the hanging lanyard strap).
'use client'

import { useEffect, useState } from 'react'
import { siteData } from '@/lib/content'
import { NAV_LINKS } from '@/lib/nav'
import OverlayMenu from '@/components/OverlayMenu'
import Logomark from '@/components/Logomark'
import SoundToggle from '@/components/SoundToggle'

export default function TopBar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const email =
    siteData.contact.links.find((l) => l.type === 'email')?.val ?? ''

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <header className={`topbar${scrolled ? ' scrolled' : ''}`}>
        <a className="topbar-brand" href="#top" aria-label="Jidan home">
          <Logomark />
        </a>
        <div className="topbar-actions">
          <SoundToggle />
          <button
            className="topbar-menu"
            aria-expanded={open}
            aria-controls="overlay-menu"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <span>MENU</span>
            <i className="topbar-menu-bars" aria-hidden="true" />
          </button>
        </div>
      </header>
      <OverlayMenu open={open} onClose={() => setOpen(false)} links={NAV_LINKS} email={email} />
    </>
  )
}