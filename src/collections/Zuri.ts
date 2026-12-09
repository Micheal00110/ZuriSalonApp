import { randomUUID } from 'node:crypto'
import { APIError, type Access, type CollectionConfig, type Field, type PayloadRequest } from 'payload'
import { refreshDirectory, removeFromDirectory } from '../lib/zuri-cache'

const admin: Access = ({ req }) => req.user?.collection === 'admins'
const customer: Access = ({ req }) => req.user?.collection === 'users'
const owner: Access = ({ req }) => req.user?.collection === 'admins' || (req.user?.collection === 'users' && { customer: { equals: req.user.id } })
const studioWrites = { create: admin, update: admin, delete: admin }
const notHidden: Access = ({ req }) => req.user?.collection === 'admins' || { listed: { equals: true } }
const catalogHooks = { afterChange: [refreshDirectory], afterDelete: [removeFromDirectory] }
const group = { group: 'Zuri' }
const internalRead = Symbol('zuri-availability')
const inviteLookup = Symbol('zuri-invite-lookup')
export const availabilityContext = () => ({ [internalRead]: true })
export const inviteContext = () => ({ [inviteLookup]: true })
const deny = () => false
const staffOnly = ({ req }: { req: PayloadRequest }) => req.user?.collection === 'admins'
const internalField = { create: deny, update: deny, read: staffOnly }
const staffField = { create: staffOnly, update: staffOnly }
type Relations = 'salons' | 'services' | 'stylists' | 'slots' | 'users' | 'visits' | 'waitlist' | 'reviews' | 'referrals'
const rel = (name: string, relationTo: Relations, extra: object = {}): Field => ({ name, type: 'relationship', relationTo, required: true, ...extra }) as Field
const name: Field = { name: 'name', type: 'text', required: true, maxLength: 100 }
const slug: Field = { name: 'slug', type: 'text', required: true, unique: true, index: true, maxLength: 100, validate: (value: unknown) => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) || 'Use lowercase letters, numbers and hyphens.' }
const listed: Field = { name: 'listed', type: 'checkbox', defaultValue: false, index: true }
const upload = (name: string): Field => ({ name, type: 'upload', relationTo: 'media' })
const recordId = <T,>(value: T | { id: T }): T => typeof value === 'object' && value && 'id' in value ? value.id : value as T
const fail = (message: string): never => { throw new APIError(message, 400, undefined, true) }

export const Users: CollectionConfig = {
  slug: 'users', auth: true, admin: { ...group, hidden: true },
  access: {
    admin: deny, create: () => true,
    read: ({ req }) => Reflect.get(req.context, inviteLookup) === true || (req.user?.collection === 'users' ? { id: { equals: req.user.id } } : false),
    update: deny, delete: deny,
  },
  fields: [
    { name: 'inviteCode', type: 'text', unique: true, access: { create: deny, update: deny } },
    { name: 'invitedByCode', type: 'text', access: { read: deny, update: deny }, admin: { hidden: true } },
    { name: 'serviceInterests', type: 'select', hasMany: true, options: ['Hair', 'Nails', 'Spa'], admin: { description: 'Services the client is interested in.' } },
    { name: 'phone', type: 'text', maxLength: 16, validate: (value: unknown) => !value || (typeof value === 'string' && /^\+[1-9]\d{7,14}$/.test(value)) || 'Use an international phone number, such as +254712345678.' },
    { name: 'phoneContactConsent', type: 'checkbox', defaultValue: false, admin: { description: 'The client explicitly agreed to be contacted by phone.' } },
    rel('invitedBy', 'users', { required: false, index: true, access: { ...internalField, read: ({ req }: { req: PayloadRequest }) => Reflect.get(req.context, inviteLookup) === true } }),
  ],
  hooks: { beforeChange: [async ({ data, operation, req }) => {
    if (operation !== 'create') return data
    const { invitedByCode, ...rest } = data
    const interests = Array.isArray(rest.serviceInterests) ? rest.serviceInterests : []
    if (interests.some((interest: unknown) => !['Hair', 'Nails', 'Spa'].includes(String(interest)))) return fail('Choose valid service interests.')
    const hasPhoneConsent = rest.phoneContactConsent === true
    const phone = typeof rest.phone === 'string' ? rest.phone.trim() : ''
    if (hasPhoneConsent && !/^\+[1-9]\d{7,14}$/.test(phone)) return fail('Enter a valid international phone number to opt in to phone contact.')
    const profile = { ...rest, ...(hasPhoneConsent ? { phone, phoneContactConsent: true } : { phone: null, phoneContactConsent: false }) }
    if (!invitedByCode) return { ...profile, inviteCode: randomUUID() }
    if (typeof invitedByCode !== 'string' || !/^[0-9a-f-]{36}$/.test(invitedByCode)) return fail('That invitation code is invalid.')
    const { docs } = await req.payload.find({ collection: 'users', context: inviteContext(), overrideAccess: false, where: { inviteCode: { equals: invitedByCode } }, depth: 0, select: {}, limit: 1 })
    if (!docs[0]) return fail('That invitation code is invalid.')
    return { ...profile, inviteCode: randomUUID(), invitedBy: docs[0].id }
  }] },
}

export const Salons: CollectionConfig = {
  slug: 'salons', admin: { ...group, useAsTitle: 'name' }, access: { read: notHidden, ...studioWrites }, hooks: catalogHooks,
  fields: [
    name, slug, listed, { name: 'neighbourhood', type: 'text', required: true },
    { name: 'intro', type: 'textarea', maxLength: 600 },
    { name: 'address', type: 'text' }, { name: 'landmark', type: 'text' },
    { name: 'mapPin', type: 'point' },
    { name: 'hours', type: 'array', maxRows: 7, fields: [
      { name: 'day', type: 'select', required: true, options: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] },
      { name: 'hours', type: 'text', required: true, admin: { description: 'Local Nairobi time, e.g. 09:00–18:00 or Closed.' } },
    ] },
    { name: 'whatsapp', type: 'text', validate: (value: unknown) => !value || (typeof value === 'string' && /^\+?[1-9]\d{7,14}$/.test(value)) || 'Use an international phone number.' },
    upload('cover'),
    { name: 'portfolio', type: 'array', maxRows: 20, fields: [upload('photo'), { name: 'caption', type: 'text' }] },
  ],
}

export const Services: CollectionConfig = {
  slug: 'services', admin: { ...group, useAsTitle: 'name' }, access: { read: notHidden, ...studioWrites }, hooks: catalogHooks,
  fields: [
    name, slug, listed, rel('salon', 'salons', { access: { update: deny } }),
    { name: 'category', type: 'select', required: true, options: ['Hair', 'Nails', 'Spa'] },
    { name: 'description', type: 'textarea', maxLength: 600 }, upload('photo'),
    { name: 'price', type: 'number', min: 0, required: true },
    { name: 'minutes', type: 'number', min: 5, max: 240, required: true },
    { name: 'terms', type: 'textarea', required: true, maxLength: 900, admin: { description: 'State the salon’s price, payment and cancellation terms. Zuri does not currently collect M-Pesa deposits.' } },
    { name: 'bookable', type: 'checkbox', defaultValue: false, admin: { description: 'Enable only for services that can be booked without an online deposit.' } },
  ],
}

export const Stylists: CollectionConfig = {
  slug: 'stylists', admin: { ...group, useAsTitle: 'name' }, access: { read: notHidden, ...studioWrites },
  fields: [name, listed, rel('salon', 'salons', { access: { update: deny } })],
}

export const Slots: CollectionConfig = {
  slug: 'slots', admin: { ...group, useAsTitle: 'startsAt' },
  access: { read: notHidden, create: admin, update: admin, delete: deny },
  indexes: [{ fields: ['stylist', 'startsAt'], unique: true }],
  fields: [
    rel('stylist', 'stylists', { access: { update: deny } }),
    rel('service', 'services', { access: { update: deny } }), listed,
    { name: 'startsAt', type: 'date', required: true, index: true, access: { update: deny }, admin: { date: { pickerAppearance: 'dayAndTime' }, description: 'Non-overlapping 4-hour reservation windows start at 08:00, 12:00 or 16:00 EAT.' } },
  ],
  hooks: { beforeChange: [async ({ data, operation, req }) => {
    if (operation !== 'create') return data
    const start = new Date(data.startsAt)
    if (![5, 9, 13].includes(start.getUTCHours()) || start.getUTCMinutes() || start.getUTCSeconds() || start.getUTCMilliseconds() || start.getTime() <= Date.now()) fail('Choose a future 08:00, 12:00 or 16:00 EAT start.')
    const [stylist, service] = await Promise.all([
      req.payload.findByID({ collection: 'stylists', id: recordId(data.stylist), req, depth: 0, overrideAccess: false }),
      req.payload.findByID({ collection: 'services', id: recordId(data.service), req, depth: 0, overrideAccess: false }),
    ])
    if (recordId(stylist.salon) !== recordId(service.salon)) fail('Choose a stylist at the service’s salon.')
    return data
  }] },
}

export const Visits: CollectionConfig = {
  slug: 'visits', admin: { ...group, useAsTitle: 'reference' },
  access: {
    create: customer,
    read: (args) => Reflect.get(args.req.context, internalRead) === true || owner(args),
    update: owner, delete: deny,
  },
  fields: [
    rel('customer', 'users', { required: false, access: { ...internalField, read: ({ req }: { req: PayloadRequest }) => staffOnly({ req }) || Reflect.get(req.context, internalRead) === true } }), rel('salon', 'salons', { required: false, access: { create: deny, update: deny } }),
    rel('service', 'services', { required: false, access: { create: deny, update: deny } }),
    rel('slot', 'slots', { access: { update: ({ req }: { req: PayloadRequest }) => req.user?.collection === 'users' } }),
    { name: 'reference', type: 'text', unique: true, access: { create: deny, update: deny } },
    { name: 'slotClaim', type: 'text', unique: true, access: internalField },
    { name: 'startsAt', type: 'date', access: { create: deny, update: deny } },
    { name: 'stylistName', type: 'text', access: { create: deny, update: deny } },
    { name: 'serviceName', type: 'text', access: { create: deny, update: deny } },
    { name: 'price', type: 'number', access: { create: deny, update: deny } },
    { name: 'minutes', type: 'number', access: { create: deny, update: deny } },
    { name: 'terms', type: 'textarea', access: { create: deny, update: deny } },
    { name: 'status', type: 'select', defaultValue: 'booked', options: ['booked', 'completed', 'cancelled'], access: staffField },
  ],
  hooks: { beforeChange: [async ({ data, operation, originalDoc, req, context }) => {
    const appUser = req.user?.collection === 'users' ? req.user : null
    if (operation === 'update' && !appUser) {
      if (originalDoc.status !== 'booked' && data.status !== originalDoc.status) fail('Completed and cancelled visits are final.')
      if (data.status === 'completed' && Date.parse(originalDoc.startsAt) + 4 * 3600000 > Date.now()) fail('Only mark a visit complete after its appointment window ends.')
      return data.status === 'cancelled' ? { ...data, slotClaim: `released:${originalDoc.reference}` } : data
    }
    if (!appUser) return fail('Sign in to book.')
    if (operation === 'update') {
      if (originalDoc.status !== 'booked' || Date.parse(originalDoc.startsAt) - Date.now() < 24 * 3600000) fail('Only upcoming visits can be changed online, at least 24 hours ahead.')
      if (context.cancelVisit === true) return { status: 'cancelled', slotClaim: `released:${originalDoc.reference}` }
    }
    const slot = await req.payload.findByID({ collection: 'slots', id: recordId(data.slot), req, depth: 2, overrideAccess: false })
    const service = slot.service
    const stylist = slot.stylist
    if (!slot.listed || Date.parse(slot.startsAt) <= Date.now() || typeof service !== 'object' || !service.listed || !service.bookable || typeof service.salon !== 'object' || !service.salon.listed || typeof stylist !== 'object' || !stylist.listed) return fail('This opening is no longer bookable.')
    if (originalDoc && recordId(originalDoc.service) !== service.id) fail('Choose another opening for the same service.')
    return {
      customer: appUser.id, slot: slot.id, salon: service.salon.id, service: service.id,
      status: 'booked', reference: originalDoc?.reference ?? randomUUID(),
      slotClaim: `slot:${slot.id}`, startsAt: slot.startsAt, stylistName: stylist.name, serviceName: service.name,
      price: originalDoc?.price ?? service.price, terms: originalDoc?.terms ?? service.terms, minutes: originalDoc?.minutes ?? service.minutes,
    }
  }] },
}

export const Reviews: CollectionConfig = {
  slug: 'reviews', admin: group,
  access: { create: customer, read: ({ req }) => req.user?.collection === 'admins' || { approved: { equals: true } }, update: admin, delete: admin },
  fields: [
    rel('visit', 'visits', { unique: true, access: { update: deny, read: staffOnly } }),
    rel('salon', 'salons', { required: false, access: { create: deny, update: deny } }),
    { name: 'rating', type: 'number', required: true, min: 1, max: 5, validate: (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5 || 'Choose 1 to 5 stars.', access: { update: deny } },
    { name: 'comment', type: 'textarea', required: true, maxLength: 600, access: { update: deny } },
    { name: 'approved', type: 'checkbox', defaultValue: false, access: staffField },
  ],
  hooks: { ...catalogHooks, beforeChange: [async ({ data, operation, req }) => {
    if (operation !== 'create') return data
    if (req.user?.collection !== 'users') return fail('Only clients can submit a visit review.')
    const visit = await req.payload.findByID({ collection: 'visits', id: recordId(data.visit), req, depth: 0, overrideAccess: false })
    if (visit.status !== 'completed') fail('A salon-confirmed completed visit is required.')
    return { ...data, salon: recordId(visit.salon), approved: false }
  }] },
}

export const Waitlist: CollectionConfig = {
  slug: 'waitlist', admin: group,
  access: { create: customer, read: owner, update: admin, delete: owner },
  indexes: [{ fields: ['customer', 'service'], unique: true }],
  fields: [
    rel('customer', 'users', { required: false, access: internalField }), rel('service', 'services', { access: { update: deny } }),
    rel('offer', 'slots', { required: false, access: staffField }),
  ],
  hooks: { beforeChange: [async ({ data, operation, req, originalDoc }) => {
    if (operation === 'create') {
      if (req.user?.collection !== 'users') return fail('Sign in to join.')
      const service = await req.payload.findByID({ collection: 'services', id: recordId(data.service), req, depth: 1, overrideAccess: false })
      if (!service.listed || !service.bookable || typeof service.salon !== 'object' || !service.salon.listed) fail('This service is not taking waitlist requests.')
      return { customer: req.user.id, service: service.id }
    }
    if (data.offer) {
      const slot = await req.payload.findByID({ collection: 'slots', id: recordId(data.offer), req, depth: 0, overrideAccess: false })
      if (!slot.listed || Date.parse(slot.startsAt) <= Date.now() || recordId(slot.service) !== recordId(originalDoc.service)) fail('Offer an upcoming opening for the waitlisted service.')
    }
    return data
  }] },
}
