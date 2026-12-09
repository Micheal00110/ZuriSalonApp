'use client'

import dynamic from 'next/dynamic'

export type MapSalon = { id: string; name: string; area: string; lat: number; lon: number }

const LeafletSalonMap = dynamic(
  () => import('./LeafletSalonMap').then((module) => module.LeafletSalonMap),
  { ssr: false, loading: () => <div className="h-full min-h-[600px] w-full bg-[#e8ede6]" aria-label="Loading Nairobi map" /> },
)

export function SalonMap({ salons, active, onSelect }: { salons: MapSalon[]; active: string; onSelect: (id: string) => void }) {
  return <LeafletSalonMap salons={salons} active={active} onSelect={onSelect} />
}
