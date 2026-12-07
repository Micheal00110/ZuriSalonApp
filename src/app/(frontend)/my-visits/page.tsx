import Link from 'next/link'
import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'
import { findOpenings, referralProgress } from '@/lib/zuri-visits'
import { AccountForm, VisitForm, fieldClass } from '@/components/zuri-controls'
import { CalendarReminder } from '@/components/calendar-reminder'
import { Shell, eat, inlineLink, kes, panel } from '@/components/zuri-public'
import { primaryButton, softButton } from '@/lib/zuri-ui'

export const dynamic = 'force-dynamic'

export default async function MyVisits() {
  const user = await appAuth.currentUser()
  if (!user) return <Shell><section className={panel}>
    <h1 className="mb-2 text-3xl font-semibold">My Zuri visits</h1>
    <p className="mb-4 text-sm text-muted">Sign in to manage bookings, check waitlist offers and review completed visits.</p>
    <div className="flex flex-wrap gap-2"><Link href="/sign-in" className={primaryButton}>Sign in</Link><Link href="/create-account" className={softButton}>Create account</Link></div>
  </section></Shell>
  const payload = await getPayloadClient()
  const options = { user, overrideAccess: false as const, depth: 2, sort: '-createdAt', limit: 30 }
  const [visits, waitlist, referrals] = await Promise.all([
    payload.find({ collection: 'visits', ...options }),
    payload.find({ collection: 'waitlist', ...options }),
    referralProgress(user),
  ])
  return <Shell>
    <header className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-semibold">My Zuri visits</h1><AccountForm mode="logout" /></header>
    {visits.docs.length === 0 && <div className={panel}><p className="mb-3">No visits yet.</p><Link href="/" className={inlineLink}>Explore salons →</Link></div>}
    {await Promise.all(visits.docs.map(async (visit) => {
      const service = typeof visit.service === 'object' ? visit.service : null
      const salon = typeof visit.salon === 'object' ? visit.salon : null
      const future = visit.status === 'booked' && visit.startsAt && Date.parse(visit.startsAt) > Date.now()
      const editable = future && Date.parse(visit.startsAt!) - Date.now() >= 24 * 3600000
      const alternatives = editable && service ? await findOpenings(service.id, user) : []
      return <article className={panel} key={visit.id}>
        <p className="text-sm font-semibold capitalize text-rose">{visit.status}</p>
        <h2 className="mt-1 text-xl font-semibold">{visit.serviceName}</h2>
        <p className="my-2 text-sm text-muted">{salon?.name} · {visit.stylistName} {visit.startsAt && `· ${eat(visit.startsAt)}`}</p>
        {typeof visit.price === 'number' && <p className="text-sm text-muted">{kes(visit.price)} · No online payment collected</p>}
        {visit.reference && <p className="break-all text-sm text-muted">Reference: {visit.reference}</p>}
        <details className="mt-2"><summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">Booking terms</summary><p className="whitespace-pre-line text-sm text-muted">{visit.terms}</p></details>
        {future && visit.startsAt && visit.reference && <CalendarReminder id={visit.reference} start={visit.startsAt} minutes={visit.minutes ?? 240} summary={`${visit.serviceName}${salon ? ` at ${salon.name}` : ''}`} />}
        {editable && <details className="mt-3"><summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Change or cancel</summary>
          <div className="grid gap-3">
            {alternatives.length ? <VisitForm intent="reschedule" id={{ name: 'visit', value: String(visit.id) }} label="Confirm new time">
              <label className="grid gap-1 text-sm">Choose another opening<select className={fieldClass} name="slot">{alternatives.map((slot) => <option key={slot.id} value={slot.id}>{typeof slot.stylist === 'object' ? slot.stylist.name : 'Stylist'} · {eat(slot.startsAt)}</option>)}</select></label>
            </VisitForm> : <p className="text-sm text-muted">No other opening is available right now.</p>}
            <VisitForm intent="cancel" id={{ name: 'visit', value: String(visit.id) }} label="Cancel visit" />
          </div>
        </details>}
        {future && !editable && <p className="mt-2 text-sm text-muted">Contact the salon for changes within 24 hours of your visit.</p>}
        {visit.status === 'completed' && <details><summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Leave a verified review</summary>
          <VisitForm intent="review" id={{ name: 'visit', value: String(visit.id) }} label="Submit review">
            <label className="grid gap-1 text-sm">Rating<select name="rating" className={fieldClass}>{[5, 4, 3, 2, 1].map((score) => <option key={score}>{score}</option>)}</select></label>
            <label className="grid gap-1 text-sm">Your review<textarea name="comment" maxLength={600} required className={fieldClass} /></label>
          </VisitForm>
        </details>}
      </article>
    }))}
    <section className={panel}><h2 className="mb-2 text-xl font-semibold">Waitlist & offers</h2>
      {waitlist.docs.length ? <ul className="grid gap-4">{waitlist.docs.map((row) => {
        const service = typeof row.service === 'object' ? row.service : null
        const offer = typeof row.offer === 'object' && row.offer && Date.parse(row.offer.startsAt) > Date.now() ? row.offer : null
        return <li key={row.id} className="grid gap-2">
          <p className="font-semibold">{service?.name ?? 'Waitlisted service'}</p>
          {offer && service ? <div className="space-y-2"><p className="text-sm text-muted">Last-minute opening · {eat(offer.startsAt)}. Not held until booked.</p><Link className={inlineLink} href={`/book/${service.slug}`}>Check opening and book →</Link></div>
            : <p className="text-sm text-muted">No current offer.</p>}
          <VisitForm intent="leave" id={{ name: 'waitlist', value: String(row.id) }} label="Leave waitlist" />
        </li>
      })}</ul> : <p className="text-sm text-muted">You haven’t joined a waitlist.</p>}
    </section>
    <section className={panel}>
      <h2 className="mb-2 text-xl font-semibold">Invite a friend</h2>
      <p className="text-sm text-muted">Share your code before they sign up. An invite qualifies after their first salon-confirmed visit.</p>
      <p className="my-2 break-all rounded-xl bg-canvas p-3 font-mono text-sm">{user.inviteCode}</p>
      <p className="text-sm font-semibold">{referrals.invited} joined · {referrals.qualified} qualified</p>
      <p className="mt-1 text-sm text-muted">Reward redemption isn’t available yet.</p>
    </section>
  </Shell>
}
