// components/SoundToggle.tsx
// Sound on/off button plus the one place that decides which action makes which sound.
'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { isSoundOn, playSound, preloadSounds, setSoundOn, subscribeSound, unlockSound, type SoundName } from '@/lib/sound'

const CLOSE = '.l03-panel-close, .overlay-close, .lb-close'
const BACKDROP = '.l03-panel-bg, .lightbox, .lb-stage'
const CARD = '.l03-card, .f05-client'
const SLIDE = '.lb-nav, .lb-thumbs img, .f05t-tab, .f05t-arrow, .l03-arrows button'
const DIALOG = '.l03-panel-bg, .lightbox.open, .overlay-menu.open'

function soundForClick(t: Element): SoundName | null {
  if (t.closest('.topbar-sound')) return null // the toggle plays its own
  if (t.closest('[aria-disabled="true"], :disabled, [aria-current="true"]')) return null
  if (t.closest(CLOSE) || t.matches(BACKDROP)) return 'close'
  if (t.closest(CARD)) return 'card'
  if (t.closest(SLIDE)) return 'slide'
  if (t.closest('a[href], button')) return 'tap'
  return null
}

function soundForKey(e: KeyboardEvent): SoundName | null {
  if (e.repeat) return null
  if (e.key === 'Escape') return document.querySelector(DIALOG) ? 'close' : null
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') return document.querySelector('.lightbox.open') ? 'slide' : null
  return null
}

export default function SoundToggle() {
  const on = useSyncExternalStore(subscribeSound, isSoundOn, () => true)

  useEffect(() => {
    // isSoundOn, not just `on`: the hydration render always says true
    if (!on || !isSoundOn()) return
    // after the page itself is done loading
    const load = () => void preloadSounds().catch(() => {})
    if (document.readyState === 'complete') load()
    else window.addEventListener('load', load, { once: true })

    const unlock = () => {
      if (unlockSound()) playSound('connect')
    }
    const onClick = (e: MouseEvent) => {
      unlock()
      const name = e.target instanceof Element ? soundForClick(e.target) : null
      if (name) playSound(name)
    }
    const onKey = (e: KeyboardEvent) => {
      unlock()
      const name = soundForKey(e)
      if (name) playSound(name)
    }
    const onLanyard = (e: Event) => playSound((e as CustomEvent<'grab' | 'release'>).detail)

    // capture: closing a panel removes the clicked button before the event bubbles up
    window.addEventListener('pointerdown', unlock, true)
    window.addEventListener('click', onClick, true)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('lanyard', onLanyard)
    return () => {
      window.removeEventListener('load', load)
      window.removeEventListener('pointerdown', unlock, true)
      window.removeEventListener('click', onClick, true)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('lanyard', onLanyard)
    }
  }, [on])

  const toggle = () => {
    setSoundOn(!on)
    if (!on) {
      unlockSound()
      playSound('connect')
    }
  }

  return (
    <button
      type="button"
      className="topbar-sound"
      aria-pressed={on}
      aria-label="Sound"
      title={on ? 'Sound on' : 'Sound off'}
      onClick={toggle}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" />
        {on ? <path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12" /> : <path d="m16 9.5 5 5M21 9.5l-5 5" />}
      </svg>
    </button>
  )
}
