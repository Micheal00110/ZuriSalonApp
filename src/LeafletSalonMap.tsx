'use client'

import { useEffect, useMemo } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import type { MapSalon } from './SalonMap'

function FollowSelection({ salon }: { salon?: MapSalon }) {
  const map = useMap()

  useEffect(() => {
    if (salon) map.flyTo([salon.lat, salon.lon], Math.max(map.getZoom(), 13), { duration: 0.45 })
  }, [map, salon?.id, salon?.lat, salon?.lon])

  return null
}

function MapControls() {
  const map = useMap()
  const controlClass = 'grid size-11 place-items-center rounded-full border border-white/80 bg-white text-xl font-semibold text-rose shadow-lg transition-colors hover:bg-[#f4e4ec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose'

  return <div className="absolute top-4 right-4 z-[500] flex flex-col gap-2">
    <button type="button" aria-label="Zoom in on map" className={controlClass} onClick={() => map.zoomIn()}>+</button>
    <button type="button" aria-label="Zoom out on map" className={controlClass} onClick={() => map.zoomOut()}>−</button>
  </div>
}

function SalonPin({ salon, index, selected, onSelect }: { salon: MapSalon; index: number; selected: boolean; onSelect: (id: string) => void }) {
  const icon = useMemo(() => L.divIcon({
    className: `zuri-leaflet-pin ${selected ? 'zuri-leaflet-pin-active' : ''}`,
    html: `<span aria-hidden="true">${index + 1}</span>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  }), [selected, index])

  return <Marker position={[salon.lat, salon.lon]} icon={icon} title={`Select ${salon.name}`} alt={`Select ${salon.name} on map`} eventHandlers={{ click: () => onSelect(salon.id) }} />
}

export function LeafletSalonMap({ salons, active, onSelect }: { salons: MapSalon[]; active: string; onSelect: (id: string) => void }) {
  const activeSalon = salons.find((salon) => salon.id === active) ?? salons[0]
  const center: [number, number] = activeSalon ? [activeSalon.lat, activeSalon.lon] : [-1.286389, 36.817223]

  return <MapContainer center={center} zoom={13} minZoom={11} maxZoom={18} scrollWheelZoom={false} zoomControl={false} className="zuri-map-canvas h-full min-h-[600px] w-full">
    <TileLayer
      attribution={'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}
      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      maxZoom={19}
    />
    <FollowSelection salon={activeSalon} />
    {salons.map((salon, index) => <SalonPin key={salon.id} salon={salon} index={index} selected={salon.id === active} onSelect={onSelect} />)}
    <MapControls />
  </MapContainer>
}
