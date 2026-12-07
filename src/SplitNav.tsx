/**
 * Split Nav — adapted from @dorianbaffier / Kokonut UI, v2.0.0 (MIT)
 * https://github.com/kokonut-labs/kokonutui
 */
import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'

export type NavLink = { href: string; name: string; icon: string }

export function SplitNav({ items, active }: { items: NavLink[]; active: string }) {
  const row = useRef<HTMLDivElement>(null)
  const links = useRef<(HTMLAnchorElement | null)[]>([])
  const pointer = useRef<{ id: number; x: number; moved: boolean; last: number; time: number; speed: number } | null>(null)
  const suppress = useRef(false)
  const foldedAt = useRef<number | null>(null)
  const [past, setPast] = useState(false)
  const [open, setOpen] = useState(false)
  const [keyboard, setKeyboard] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [scrub, setScrub] = useState<number | null>(null)
  const [metrics, setMetrics] = useState({ width: 0, centers: [] as number[], widths: [] as number[] })
  const index = Math.max(0, items.findIndex((item) => item.href === active))
  const focus = scrub ?? keyboard ?? index
  const folded = past && !open && keyboard === null && scrub === null && metrics.width > 0

  useEffect(() => {
    const scroll = () => {
      setPast(window.scrollY > 80)
      if (foldedAt.current !== null && (window.scrollY <= 80 || Math.abs(window.scrollY - foldedAt.current) > 80)) {
        foldedAt.current = null
        setOpen(false)
      }
    }
    scroll()
    window.addEventListener('scroll', scroll, { passive: true })
    return () => window.removeEventListener('scroll', scroll)
  }, [])

  useEffect(() => {
    if (!row.current) return
    const measure = () => {
      const nodes = links.current.slice(0, items.length)
      setMetrics({
        width: row.current?.offsetWidth ?? 0,
        centers: nodes.map((node) => (node?.offsetLeft ?? 0) + (node?.offsetWidth ?? 0) / 2),
        widths: nodes.map((node) => node?.offsetWidth ?? 0),
      })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(row.current)
    links.current.slice(0, items.length).forEach((node) => node && observer.observe(node))
    measure()
    return () => observer.disconnect()
  }, [items])

  const gaps = items.slice(1).map((_, i) => {
    const bump = (n: number) => Math.max(0, 1 - Math.abs(focus - n))
    return Math.max(8 * Math.max(bump(i), bump(i + 1)), scrub === null && hover !== Math.round(focus) && (hover === i || hover === i + 1) ? 2 : 0)
  })
  const foldedCenter = (metrics.width - 48) / 2
  const at = (clientX: number) => {
    const x = clientX - (row.current?.getBoundingClientRect().left ?? 0)
    const { centers } = metrics
    if (!centers.length || x <= centers[0]) return 0
    for (let i = 1; i < centers.length; i++) {
      if (x < centers[i]) return i - 1 + (x - centers[i - 1]) / Math.max(1, centers[i] - centers[i - 1])
    }
    return items.length - 1
  }
  const end = (event: PointerEvent<HTMLDivElement>, commit: boolean) => {
    const drag = pointer.current
    if (!drag || drag.id !== event.pointerId) return
    pointer.current = null
    setScrub(null)
    if (!drag.moved || !commit) return
    const projected = event.timeStamp - drag.time < 90 ? Math.max(-150, Math.min(150, drag.speed * 110)) : 0
    suppress.current = true
    window.setTimeout(() => { suppress.current = false }, 0)
    links.current[Math.round(at(event.clientX + projected))]?.click()
  }

  return <nav aria-label="Main" className="flex min-w-0 justify-center px-2">
    <div ref={row} className="relative flex touch-pan-y select-none" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setKeyboard(null)
    }} onPointerDown={(event) => {
      if (folded || event.button !== 0 || !event.isPrimary) return
      pointer.current = { id: event.pointerId, x: event.clientX, moved: false, last: event.clientX, time: event.timeStamp, speed: 0 }
    }} onPointerMove={(event) => {
      const drag = pointer.current
      if (!drag || drag.id !== event.pointerId) return
      if (!drag.moved) {
        if (!event.buttons || Math.abs(event.clientX - drag.x) < 4) return
        drag.moved = true
        event.currentTarget.setPointerCapture(event.pointerId)
      }
      drag.speed = (event.clientX - drag.last) / Math.max(1, event.timeStamp - drag.time)
      drag.last = event.clientX
      drag.time = event.timeStamp
      setScrub(at(event.clientX))
    }} onPointerUp={(event) => end(event, true)} onPointerCancel={(event) => end(event, false)} onPointerLeave={() => {
      if (!pointer.current?.moved) pointer.current = null
    }} onClickCapture={(event) => {
      if (suppress.current && event.nativeEvent.isTrusted) {
        event.preventDefault()
        event.stopPropagation()
      }
    }} onKeyDown={(event) => {
      const from = links.current.indexOf(document.activeElement as HTMLAnchorElement)
      const next = event.key === 'ArrowLeft' ? from - 1 : event.key === 'ArrowRight' ? from + 1 : event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : null
      if (from < 0 || next === null) return
      event.preventDefault()
      links.current[Math.min(items.length - 1, Math.max(0, next))]?.focus()
    }}>
      {items.map((item, i) => {
        const selected = i === Math.round(focus)
        const hidden = folded && i !== index
        const offset = folded ? foldedCenter - (metrics.centers[i] ?? foldedCenter) : gaps.slice(0, i).reduce((a, b) => a + b, 0) - gaps.reduce((a, b) => a + b, 0) / 2
        return <a key={item.href} href={item.href} draggable={false} role="link"
          ref={(node) => { links.current[i] = node }} aria-current={i === index ? 'page' : undefined} inert={hidden}
          onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHover(i) }}
          onPointerLeave={() => setHover((value) => value === i ? null : value)}
          onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) setKeyboard(i) }}
          style={{ transform: `translateX(${offset}px)` }}
          className={`relative isolate flex h-12 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[13px] bg-ink px-2 text-[12px] font-medium transition-[transform,opacity,color] duration-300 ease-[cubic-bezier(.2,.75,.3,1)] focus-visible:z-30 focus-visible:outline-pink-300 sm:px-3 sm:text-sm ${i === index ? 'z-20' : 'z-10'} ${selected ? 'text-white' : 'text-[#ded2dc]'} ${hidden ? 'pointer-events-none opacity-0' : ''}`}>
          {!folded && gaps[i - 1] < 1 && <span className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-3 bg-ink" />}
          {!folded && gaps[i] < 1 && <span className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-3 bg-ink" />}
          <img className="hidden shrink-0 brightness-0 invert md:block" src={`/assets/${item.icon}`} alt="" />
          {item.name}
          <span className={`absolute bottom-1.5 h-0.5 w-3 rounded-full bg-[#f8a6cb] transition-transform ${selected ? 'scale-x-100' : 'scale-x-0'}`} />
        </a>
      })}
      <button type="button" aria-label="Show all links" aria-expanded={!folded} inert={!folded}
        onClick={() => {
          foldedAt.current = window.scrollY
          setOpen(true)
          links.current[index]?.focus({ preventScroll: true })
        }}
        style={{ transform: `translateX(${foldedCenter + (metrics.widths[index] ?? 0) / 2 + 4}px)` }}
        className={`absolute left-0 z-30 grid size-12 place-items-center rounded-[13px] bg-ink text-white transition-[opacity,transform] duration-300 ${folded ? '' : 'pointer-events-none opacity-0'}`}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6" /></svg>
      </button>
    </div>
  </nav>
}
