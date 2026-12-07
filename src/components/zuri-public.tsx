import Link from 'next/link'
import type { ReactNode } from 'react'
import { getSalons, getServices } from '@/lib/zuri-directory'
import type { Salon, Service } from '@/payload-types'
import { SalonImage } from './zuri-controls'
import { outlineButton, softButton } from '@/lib/zuri-ui'

export const panel = 'rounded-[24px] border border-line bg-white p-5 sm:p-6'
export const inlineLink = softButton
export const kes = (value: number) => `KSh ${value.toLocaleString('en-KE')}`
export const eat = (value: string) => new Intl.DateTimeFormat('en-KE', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Nairobi',
}).format(new Date(value)) + ' EAT'

export function Shell({ children, back = '/', backLabel = 'Discover' }: { children: ReactNode; back?: string; backLabel?: string }) {
  return <main className="mx-auto grid w-full max-w-[820px] gap-5 px-4 pb-14 pt-4 sm:px-8">
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
      <Link href="/" aria-label="Zuri home" className="flex min-h-11 items-center rounded-md text-3xl font-semibold tracking-[-.06em]">zuri</Link>
      <nav aria-label="Page links" className="flex min-w-0 flex-wrap gap-2">
        <Link href={back} className={outlineButton}><span aria-hidden="true">←</span> {backLabel}</Link>
        <Link href="/my-visits" className={softButton}>My visits</Link>
      </nav>
    </header>
    {children}
  </main>
}

export function PortfolioPhoto({ image, fallback }: { image: Salon['cover']; fallback: string }) {
  const media = typeof image === 'object' ? image : null
  return <SalonImage key={media?.url ?? fallback} src={media?.url} alt={media?.alt ?? fallback} />
}

export function ServiceRows({ services }: { services: Service[] }) {
  return services.length ? <ul className="grid gap-2">
    {services.map((service) => <li key={service.id}>
      <Link href={`/services/${service.slug}`} className={`${softButton} min-h-14 w-full flex-wrap !justify-between !rounded-2xl text-left`}>
        <span>{service.name}</span><span className="text-sm font-medium text-muted">{service.minutes} min · {kes(service.price)} <span aria-hidden="true">→</span></span>
      </Link>
    </li>)}
  </ul> : <p className="mt-2 text-sm text-muted">No services have been published yet.</p>
}

export async function Directory() {
  let salons: Awaited<ReturnType<typeof getSalons>> = []
  let services: Awaited<ReturnType<typeof getServices>> = []
  let directoryUnavailable = false
  try {
    ;[salons, services] = await Promise.all([getSalons(), getServices()])
  } catch (error) {
    console.error('Could not load the salon directory from Payload.', error)
    directoryUnavailable = true
  }

  return <section aria-labelledby="salon-directory" className="mt-5 rounded-[22px] border border-line bg-white p-4">
    <h2 id="salon-directory" className="text-lg font-semibold">Nairobi salon directory</h2>
    {directoryUnavailable ? <p className="mt-1 text-sm text-muted">The salon directory is temporarily unavailable. Please try again later.</p> : salons.length ? <ul className="mt-2 grid gap-3 sm:grid-cols-2">
      {salons.map((salon) => <li key={salon.id} className="rounded-2xl bg-canvas p-3">
        {salon.cover && <PortfolioPhoto image={salon.cover} fallback={salon.name} />}
        <Link href={`/salons/${salon.slug}`} className={`${inlineLink} my-2`}>{salon.name} <span aria-hidden="true">→</span></Link>
        <p className="text-sm text-muted">{salon.neighbourhood} · {services.filter(({ salon: studio }) => typeof studio === 'object' && studio.id === salon.id).length} services</p>
      </li>)}
    </ul> : <p className="mt-1 text-sm text-muted">Salon listings will appear here when they’re published.</p>}
  </section>
}
