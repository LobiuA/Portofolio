// Smooth scrolling ported from the Owner's reference (pasted-text-3.txt), with the
// Framer property-control API removed. Momentum for mouse wheels and trackpads only;
// touch stays native and prefers-reduced-motion falls back to the browser's own scrolling.
'use client'

import { useEffect } from 'react'

interface SmoothScrollProps {
  smoothness?: number
  wheelSpeed?: number
  children: React.ReactNode
}

// can the wheel scroll a nested scrollable element (menus, modals, code blocks) instead of the page?
function nestedScroller(start: EventTarget | null, dy: number) {
  let el = start instanceof Element ? start : null
  while (el && el !== document.body && el !== document.documentElement) {
    const s = getComputedStyle(el)
    if (
      /(auto|scroll|overlay)/.test(s.overflowY) &&
      el.scrollHeight > el.clientHeight + 1
    ) {
      if (
        dy < 0
          ? el.scrollTop > 0
          : el.scrollTop + el.clientHeight < el.scrollHeight - 1
      )
        return true
    }
    el = el.parentElement
  }
  return false
}

interface Scroller {
  users: number
  rate: number
  speed: number
  destroy: () => void
}

// One scroller is shared by every instance on the site. During a page transition the old
// and new page are mounted together, so the scroller is handed over instead of torn down.
function createScroller(): Scroller {
  const root = document.documentElement
  const prevBehavior = root.style.scrollBehavior
  root.style.scrollBehavior = 'auto'
  let target = window.scrollY
  let current = window.scrollY
  let raf = 0
  let last = 0
  let animating = false
  const maxScroll = () => Math.max(0, root.scrollHeight - window.innerHeight)

  const tick = (now: number) => {
    raf = 0
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
    last = now
    current += (target - current) * (1 - Math.exp(-dt * scroller.rate))
    if (Math.abs(target - current) < 0.4) {
      current = target
      animating = false
    }
    window.scrollTo(0, current)
    if (animating) raf = requestAnimationFrame(tick)
    else last = 0
  }
  const stop = () => {
    if (!animating) return
    animating = false
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    last = 0
    target = current = window.scrollY
  }
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || e.defaultPrevented) return
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
    if (nestedScroller(e.target, e.deltaY)) return
    e.preventDefault()
    const unit =
      e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1
    if (!animating) target = current = window.scrollY
    target = Math.max(
      0,
      Math.min(maxScroll(), target + e.deltaY * unit * scroller.speed)
    )
    animating = true
    if (!raf) raf = requestAnimationFrame(tick)
  }
  // keyboard, scrollbar, anchor jumps and page changes take over from an ongoing glide
  const onScroll = () => {
    if (!animating) target = current = window.scrollY
  }
  const onKey = (e: KeyboardEvent) => {
    if (
      [
        'ArrowUp',
        'ArrowDown',
        'PageUp',
        'PageDown',
        'Home',
        'End',
        ' ',
      ].includes(e.key)
    )
      stop()
  }
  window.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKey)
  window.addEventListener('pointerdown', stop)
  window.addEventListener('popstate', stop)

  const scroller: Scroller = {
    users: 0,
    rate: 10,
    speed: 1,
    destroy: () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', stop)
      window.removeEventListener('popstate', stop)
      root.style.scrollBehavior = prevBehavior
    },
  }
  return scroller
}

export default function SmoothScrollProvider({
  children,
  smoothness = 0.6,
  wheelSpeed = 1,
}: SmoothScrollProps) {
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    const w = window as unknown as { __smoothScroll?: Scroller | null }
    let scroller = w.__smoothScroll as Scroller | null
    if (!scroller || typeof scroller.destroy !== 'function') {
      scroller = createScroller()
      w.__smoothScroll = scroller
    }
    // the most recently mounted page sets the feel
    scroller.users++
    scroller.rate = 4 + (1 - Math.max(0, Math.min(1, smoothness))) * 16
    scroller.speed = wheelSpeed
    const mine = scroller
    return () => {
      mine.users--
      if (mine.users <= 0) {
        mine.destroy()
        if (w.__smoothScroll === mine) w.__smoothScroll = null
      }
    }
  }, [smoothness, wheelSpeed])

  return <>{children}</>
}