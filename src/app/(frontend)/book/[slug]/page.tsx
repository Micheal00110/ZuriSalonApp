import { notFound } from 'next/navigation'
import Link from 'next/link'
import { appAuth } from '@/lib/app-auth'
import { findBySlug } from '@/lib/payload'
import { findOpenings } from '@/lib/zuri-visits'
import { VisitForm, fieldClass } from '@/components/zuri-controls'
import { Shell, eat, kes, panel } from '@/components/zuri-public'
import { primaryButton, softButton } from '@/lib/zuri-ui'

export const dynamic = 'force-dynamic'

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [service, user] = await Promise.all([findBySlug('services', slug), appAuth.currentUser()])
  if (!service || typeof service.salon !== 'object' || !service.salon.listed) notFound()
  const slots = service.bookable ? await findOpenings(service.id, user ?? undefined) : []
  return <Shell back={`/services/${slug}`} backLabel="Service">
    <div><p className="text-sm font-semibold text-rose">{service.salon.name}</p><h1 className="mt-1 text-3xl font-semibold">{service.name}</h1><p className="mt-2 text-sm text-muted">{kes(service.price)} · {service.minutes} minutes</p></div>
    <section className={panel}><h2 className="mb-3 text-xl font-semibold">Stylist openings</h2>
      {slots.length ? user ? <VisitForm intent="book" label="Book visit">
        <label className="grid gap-1 text-sm">Choose your stylist and time
          <select className={fieldClass} name="slot" required>{slots.map((slot) => <option key={slot.id} value={slot.id}>{typeof slot.stylist === 'object' ? slot.stylist.name : 'Stylist'} · {eat(slot.startsAt)}</option>)}</select>
        </label>
        <p className="whitespace-pre-line text-sm text-muted">{service.terms}</p>
        <p className="text-sm text-muted">No online deposit will be taken. Changes online require 24 hours’ notice.</p>
      </VisitForm> : <ul className="grid gap-2">{slots.map((slot) => <li key={slot.id} className="text-sm text-muted">{typeof slot.stylist === 'object' ? slot.stylist.name : 'Stylist'} · {eat(slot.startsAt)}</li>)}</ul>
      : <p className="text-sm text-muted">{service.bookable ? 'No upcoming openings have been posted.' : 'This service is not bookable online.'}</p>}
      {service.bookable && !user && <div className="mt-4"><h3 className="mb-2 font-semibold">Sign in to book or join the waitlist</h3>
        <div className="flex flex-wrap gap-2">
          <Link href={`/sign-in?next=${encodeURIComponent(`/book/${slug}`)}`} className={primaryButton}>Sign in</Link>
          <Link href={`/create-account?next=${encodeURIComponent(`/book/${slug}`)}`} className={softButton}>Create account</Link>
        </div>
      </div>}
    </section>
    {service.bookable && user && <section className={panel}><h2 className="mb-2 text-xl font-semibold">Waiting for a better time?</h2>
      <p className="mb-3 text-sm text-muted">If the salon offers a last-minute opening, it will appear in My visits. An offer doesn’t hold the time.</p>
      <VisitForm intent="join" id={{ name: 'service', value: String(service.id) }} label="Join waitlist" />
    </section>}
  </Shell>
}
