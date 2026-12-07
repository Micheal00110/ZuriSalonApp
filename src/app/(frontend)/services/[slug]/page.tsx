import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getService, getServices } from '@/lib/zuri-directory'
import { PortfolioPhoto, Shell, kes, panel, inlineLink } from '@/components/zuri-public'
import { ShareLink } from '@/components/zuri-controls'

export const dynamic = 'force-static'
export async function generateStaticParams() {
  return (await getServices()).map(({ slug }) => ({ slug }))
}
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props) {
  const data = await getService((await params).slug)
  return data ? { title: `${data.service.name} at ${data.salon.name} · Zuri`, description: data.service.description ?? undefined } : {}
}

export default async function ServicePage({ params }: Props) {
  const data = await getService((await params).slug)
  if (!data) notFound()
  const { service, salon } = data
  return <Shell back={`/salons/${salon.slug}`} backLabel={salon.name}>
    <section className={panel}>
      <p className="text-sm font-semibold text-rose">{service.category} · {salon.neighbourhood}</p>
      <h1 className="my-2 text-4xl font-semibold tracking-tight">{service.name}</h1>
      <p className="mb-3 text-sm font-semibold">{kes(service.price)} · {service.minutes} min</p>
      {service.description && <p className="mb-3 text-sm leading-6 text-muted">{service.description}</p>}
      <ShareLink />
      {service.photo && <div className="mt-4"><PortfolioPhoto image={service.photo} fallback={service.name} /></div>}
    </section>
    <section className={panel}>
      <h2 className="mb-2 text-xl font-semibold">Booking terms</h2>
      <p className="whitespace-pre-line text-sm leading-6 text-muted">{service.terms}</p>
      <p className="mt-2 text-sm text-muted">Zuri isn’t collecting M-Pesa deposits. Online changes are available at least 24 hours ahead.</p>
      {service.bookable ? <Link href={`/book/${service.slug}`} className={inlineLink}>Find a stylist and time →</Link> : <p className="mt-2 text-sm font-semibold">Online booking isn’t available for this service.</p>}
    </section>
  </Shell>
}
