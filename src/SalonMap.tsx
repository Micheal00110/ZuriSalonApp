import { useLayoutEffect, useRef, useState } from 'react'

type Point = { x: number; y: number }
export type MapSalon = { id: string; name: string; area: string; lat: number; lon: number }

const project = (lat: number, lon: number): Point => ({
  x: (lon + 180) / 360,
  y: (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2,
})
const tileSize = 256
const power = (zoom: number) => tileSize * 2 ** zoom
const nairobi = project(-1.29, 36.82)

export function SalonMap({ salons, active, onSelect }: { salons: MapSalon[]; active: string; onSelect: (id: string) => void }) {
  const viewport = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; origin: Point; pointer: Point } | null>(null)
  const [size, setSize] = useState({ x: 0, y: 0 })
  const [override, setOverride] = useState<{ center: Point; zoom: number } | null>(null)
  const [failedTiles, setFailedTiles] = useState<Record<string, true>>({})
  const pins = salons.map((salon) => ({ ...salon, point: project(salon.lat, salon.lon) }))
  const minX = Math.min(...pins.map(({ point }) => point.x))
  const maxX = Math.max(...pins.map(({ point }) => point.x))
  const minY = Math.min(...pins.map(({ point }) => point.y))
  const maxY = Math.max(...pins.map(({ point }) => point.y))
  const fitCenter = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 }
  const fitZoom = [15, 14, 13, 12, 11].find((zoom) => (
    (maxX - minX) * power(zoom) + 120 < size.x && (maxY - minY) * power(zoom) + 120 < size.y
  )) ?? 11
  const { center, zoom } = override ?? { center: fitCenter, zoom: fitZoom }
  const scale = power(zoom)
  const left = center.x * scale - size.x / 2
  const top = center.y * scale - size.y / 2
  const tiles: { key: string; x: number; y: number; url: string }[] = []
  if (size.x && size.y) {
    for (let x = Math.floor(left / tileSize); x <= Math.floor((left + size.x - 1) / tileSize); x++) {
      for (let y = Math.floor(top / tileSize); y <= Math.floor((top + size.y - 1) / tileSize); y++) {
        const key = `${zoom}/${x}/${y}`
        tiles.push({ key, x: x * tileSize, y: y * tileSize, url: `https://tile.openstreetmap.org/${key}.png` })
      }
    }
  }

  useLayoutEffect(() => {
    const node = viewport.current
    if (!node) return
    const resize = () => setSize({ x: node.clientWidth, y: node.clientHeight })
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const pan = (origin: Point, x: number, y: number) => setOverride({
    zoom,
    center: {
      x: Math.max(nairobi.x - .00065, Math.min(nairobi.x + .00065, origin.x + x / scale)),
      y: Math.max(nairobi.y - .00065, Math.min(nairobi.y + .00065, origin.y + y / scale)),
    },
  })
  const changeZoom = (delta: number) => setOverride({
    center: pins.find((pin) => pin.id === active)?.point ?? center,
    zoom: Math.max(11, Math.min(17, zoom + delta)),
  })
  const control = 'pointer-events-auto grid min-h-11 min-w-11 place-items-center bg-white px-2 text-sm font-semibold text-ink shadow-sm hover:bg-[#f6eaf1] disabled:text-muted'

  return <section aria-label="Salon locations" className="overflow-hidden rounded-[24px] border border-line bg-white">
    <div className="relative isolate">
      <div
        ref={viewport}
        className="relative h-[340px] touch-pan-y overflow-hidden bg-[#e8ede6] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-rose sm:h-[450px]"
        aria-label="Nairobi map. Use arrow keys to pan."
        role="region"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return
          const delta: Record<string, Point> = { ArrowLeft: { x: -64, y: 0 }, ArrowRight: { x: 64, y: 0 }, ArrowUp: { x: 0, y: -64 }, ArrowDown: { x: 0, y: 64 } }
          if (!delta[event.key]) return
          event.preventDefault()
          pan(center, delta[event.key].x, delta[event.key].y)
        }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest('button')) return
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { id: event.pointerId, origin: center, pointer: { x: event.clientX, y: event.clientY } }
        }}
        onPointerMove={(event) => {
          const start = drag.current
          if (start?.id === event.pointerId) pan(start.origin, start.pointer.x - event.clientX, start.pointer.y - event.clientY)
        }}
        onLostPointerCapture={() => { drag.current = null }}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#d5dfd5_1px,transparent_1px),linear-gradient(to_bottom,#d5dfd5_1px,transparent_1px)] bg-size-[32px_32px]" />
        {tiles.filter(({ key }) => !failedTiles[key]).map((tile) => (
          <img key={tile.key} src={tile.url} alt="" draggable={false} referrerPolicy="strict-origin-when-cross-origin" width={tileSize} height={tileSize}
            className="pointer-events-none absolute max-w-none"
            style={{ left: Math.round(tile.x - left), top: Math.round(tile.y - top) }}
            onError={() => setFailedTiles((previous) => ({ ...previous, [tile.key]: true }))}
          />
        ))}
        {pins.map(({ id, name, point }, index) => {
          const x = point.x * scale - left
          const y = point.y * scale - top
          if (!size.x || x < 22 || x > size.x - 22 || y < 22 || y > size.y - 22) return null
          const selected = id === active
          return <button key={id} type="button" aria-label={`Select ${name} on the map`} aria-pressed={selected}
            onClick={() => onSelect(id)} style={{ left: x, top: y }}
            className={`absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 text-sm font-semibold shadow-lg ring-2 ring-white/80 ${selected ? 'z-10 border-white bg-rose text-white' : 'border-rose bg-white text-rose hover:bg-[#f6eaf1]'}`}>
            {String(index + 1).padStart(2, '0')}
          </button>
        })}
      </div>
      <div className="absolute top-3 right-3 flex flex-col gap-px overflow-visible">
        <button aria-label="Zoom in" disabled={zoom >= 17} onClick={() => changeZoom(1)} className={`${control} rounded-t-xl`}><span aria-hidden="true" className="text-lg">+</span></button>
        <button aria-label="Zoom out" disabled={zoom <= 11} onClick={() => changeZoom(-1)} className={`${control} rounded-b-xl`}><span aria-hidden="true" className="text-lg">−</span></button>
        <button onClick={() => setOverride(null)} className={`${control} mt-2 rounded-xl`} aria-label="Show all salon pins"><img alt="" src="/assets/13778.svg" /></button>
      </div>
      <span className="pointer-events-none absolute top-3 left-3 max-w-[calc(100%-5rem)] rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink">
        {tiles.some(({ key }) => failedTiles[key]) ? 'Some map imagery is unavailable' : 'Nairobi, Kenya'}
      </span>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-x-3 px-3 text-xs text-muted">
      <span>Approximate neighborhood pins</span>
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline">© OpenStreetMap contributors</a>
    </div>
  </section>
}
