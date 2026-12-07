import { notFound } from 'next/navigation'
import { getSalon, getSalons, getServices } from '@/lib/zuri-directory'
import { PortfolioPhoto, ServiceRows, Shell, inlineLink, panel } from '@/components/zuri-public'
import { ShareLink } from '@/components/zuri-controls'

export const dynamic = 'force-static'
export async function generateStaticParams() {
  return (await getSalons()).map(({ slug }) => ({ slug }))
}
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props) {
  const data = await getSalon((await params).slug)
  return data ? { title: `${data.salon.name} · Zuri`, description: data.salon.intro ?? undefined } : {}
}

export default async function SalonPage({ params }: Props) {
  const slug = (await params).slug
  const [data, services] = await Promise.all([getSalon(slug), getServices()])
  if (!data) notFound()
  const { salon, reviews } = data
  const pin = salon.mapPin
  const hasPin = pin && pin.length === 2 && pin.every(Number.isFinite)
  const map = hasPin ? `https://www.openstreetmap.org/?mlat=${pin[1]}&mlon=${pin[0]}#map=18/${pin[1]}/${pin[0]}` : null
  return <Shell>
    <section className={panel}>
      <p className="text-sm font-semibold text-rose">{salon.neighbourhood} · Nairobi</p>
      <h1 className="my-2 text-4xl font-semibold tracking-tight">{salon.name}</h1>
      {salon.intro && <p className="mb-3 text-sm leading-6 text-muted">{salon.intro}</p>}
      <ShareLink />
      {salon.cover && <div className="mt-4"><PortfolioPhoto image={salon.cover} fallback={salon.name} /></div>}
    </section>
    <section className={panel}><h2 className="mb-2 text-xl font-semibold">Services</h2>
      <ServiceRows services={services.filter(({ salon: studio }) => typeof studio === 'object' && studio.id === salon.id)} />
      {salon.whatsapp && <a className={inlineLink} target="_blank" rel="noreferrer" href={`https://wa.me/${salon.whatsapp.replace(/^\+/, '')}?text=${encodeURIComponent(`Hi ${salon.name}, I’d like a quote and availability for a custom style.`)}`}>Request a style on WhatsApp ↗</a>}
    </section>
    <section className={panel}><h2 className="mb-2 text-xl font-semibold">Find the salon</h2>
      <p className="text-sm text-muted">{salon.address || 'Street address not provided yet.'}</p>
      {salon.landmark && <p className="mt-1 text-sm text-muted">Landmark: {salon.landmark}</p>}
      {map && <a className={inlineLink} href={map} target="_blank" rel="noreferrer">Open exact map pin ↗</a>}
      <h3 className="mt-4 font-semibold">Opening hours</h3>
      {salon.hours?.length ? <dl className="mt-2 grid gap-1 text-sm text-muted">
        {salon.hours.map((row) => <div key={row.id ?? row.day} className="flex flex-wrap justify-between gap-x-3"><dt>{row.day}</dt><dd>{row.hours}</dd></div>)}
      </dl> : <p className="mt-1 text-sm text-muted">Hours haven’t been published.</p>}
    </section>
    <section className={panel}><h2 className="mb-3 text-xl font-semibold">Portfolio</h2>
      {salon.portfolio?.length ? <div className="grid grid-cols-2 gap-3">
        {salon.portfolio.map(({ id, photo, caption }, index) => <figure key={id ?? index}><PortfolioPhoto image={photo} fallback="Salon portfolio" />
          {caption && <figcaption className="mt-1 text-sm text-muted">{caption}</figcaption>}</figure>)}
      </div> : <p className="text-sm text-muted">No salon portfolio photos yet.</p>}
    </section>
    <section className={panel}><h2 className="mb-3 text-xl font-semibold">Verified visit reviews</h2>
      {reviews.length ? <ul className="grid gap-3">{reviews.map((review) => <li className="rounded-xl bg-canvas p-3" key={review.id}>
        <p className="text-sm font-semibold">{review.rating} / 5 · Completed visit</p><p className="mt-1 break-words text-sm text-muted">{review.comment}</p>
      </li>)}</ul> : <p className="text-sm text-muted">No verified reviews yet.</p>}
    </section>
  </Shell>
}
