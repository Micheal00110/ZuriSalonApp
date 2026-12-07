import { availabilityContext, inviteContext } from '@/collections/Zuri'
import { getPayloadClient } from './payload'
import type { Service, User } from '@/payload-types'

export async function findOpenings(service: Service['id'], user?: User, claimedSlot?: unknown) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'slots', overrideAccess: false, user, sort: 'startsAt', depth: 2, pagination: false,
    where: { service: { equals: service }, startsAt: { greater_than: new Date().toISOString() } },
  })
  const candidates = docs.filter((slot) =>
    typeof slot.stylist === 'object' && slot.stylist.listed && typeof slot.service === 'object'
    && slot.service.bookable && typeof slot.service.salon === 'object' && slot.service.salon.listed)
  if (!candidates.length) return []
  const claims = await payload.find({
    collection: 'visits', overrideAccess: false, user, context: availabilityContext(), depth: 0, pagination: false,
    where: { slot: { in: candidates.map(({ id }) => id) }, status: { in: ['booked', 'completed'] } },
    select: { slot: true },
  })
  const reserved = new Set(claims.docs.map(({ slot }) => typeof slot === 'object' ? slot.id : slot))
  return candidates.filter((slot) => slot.id !== claimedSlot && !reserved.has(slot.id)).slice(0, 20)
}

export async function referralProgress(user: User) {
  const payload = await getPayloadClient()
  const { docs: guests } = await payload.find({
    collection: 'users', context: inviteContext(), user, overrideAccess: false,
    where: { invitedBy: { equals: user.id } }, select: {}, pagination: false, depth: 0,
  })
  if (!guests.length) return { invited: 0, qualified: 0 }
  const visits = await payload.findDistinct({
    collection: 'visits', field: 'customer', context: availabilityContext(), user, overrideAccess: false,
    where: { customer: { in: guests.map(({ id }) => id) }, status: { equals: 'completed' } },
  })
  return { invited: guests.length, qualified: visits.totalDocs }
}
