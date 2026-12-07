'use server'

import { APIError } from 'payload'
import { appAuth } from './app-auth'
import { getPayloadClient } from './payload'

type Result = { error?: string; message?: string }
const key = (form: FormData, field: string) => {
  const value = form.get(field)
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{1,96}$/.test(value) ? value : null
}

export async function visitAction(_: Result, form: FormData): Promise<Result> {
  try {
    const user = await appAuth.currentUser()
    if (!user) return { error: 'Sign in to continue.' }
    const payload = await getPayloadClient()
    const options = { user, overrideAccess: false as const, depth: 0 }
    const intent = form.get('intent')
    const visitId = key(form, 'visit')
    const slotToken = key(form, 'slot')
    const serviceToken = key(form, 'service')
    const rowToken = key(form, 'waitlist')
    const getSlot = async (token: string) => (await payload.find({ collection: 'slots', ...options, where: { id: { equals: token } }, limit: 1 })).docs[0]
    if (intent === 'book' && slotToken) {
      const slot = await getSlot(slotToken)
      if (!slot) return { error: 'That opening is unavailable.' }
      await payload.create({ collection: 'visits', ...options, data: { slot: slot.id } })
      return { message: 'Visit booked. No online payment was taken.' }
    }
    if ((intent === 'cancel' || intent === 'reschedule' || intent === 'review') && visitId) {
      const visit = (await payload.find({ collection: 'visits', ...options, where: { id: { equals: visitId } }, limit: 1 })).docs[0]
      if (!visit) return { error: 'Visit not found.' }
      if (intent === 'cancel') {
        await payload.update({ collection: 'visits', id: visit.id, ...options, context: { cancelVisit: true }, data: {} })
        return { message: 'Visit cancelled.' }
      }
      if (intent === 'reschedule' && slotToken) {
        const slot = await getSlot(slotToken)
        if (!slot) return { error: 'That opening is unavailable.' }
        await payload.update({ collection: 'visits', id: visit.id, ...options, data: { slot: slot.id } })
        return { message: 'Visit rescheduled.' }
      }
      if (intent === 'review') {
        const rating = Number(form.get('rating'))
        const value = form.get('comment')
        const comment = typeof value === 'string' ? value.trim() : ''
        if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !comment || comment.length > 600) return { error: 'Choose a rating and write up to 600 characters.' }
        await payload.create({ collection: 'reviews', ...options, data: { visit: visit.id, rating, comment } })
        return { message: 'Review submitted for moderation.' }
      }
    }
    if (intent === 'join' && serviceToken) {
      const service = (await payload.find({ collection: 'services', ...options, where: { id: { equals: serviceToken } }, limit: 1 })).docs[0]
      if (!service) return { error: 'Service not found.' }
      await payload.create({ collection: 'waitlist', ...options, data: { service: service.id } })
      return { message: 'You’re on the waitlist. Check My Zuri visits for offers.' }
    }
    if (intent === 'leave' && rowToken) {
      const entry = (await payload.find({ collection: 'waitlist', ...options, where: { id: { equals: rowToken } }, limit: 1 })).docs[0]
      if (!entry) return { error: 'Waitlist entry not found.' }
      await payload.delete({ collection: 'waitlist', id: entry.id, ...options })
      return { message: 'You left the waitlist.' }
    }
    return { error: 'Choose a valid option.' }
  } catch (error) {
    if (error instanceof APIError && error.status === 400 && error.isPublic && error.name === 'APIError') return { error: error.message }
    return { error: 'Could not save this change. The opening may have been taken, or you may have already submitted this request.' }
  }
}
