import { unstable_cache } from 'next/cache'
import { findBySlug, getPayloadClient } from './payload'
import { detailTag, directoryTag } from './zuri-cache'

export const getSalons = unstable_cache(async () => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'salons', overrideAccess: false, sort: 'name', depth: 1, pagination: false })
  return docs
}, ['zuri-salons-v1'], { tags: [directoryTag] })

export const getServices = unstable_cache(async () => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'services', overrideAccess: false, sort: 'name', depth: 1, pagination: false })
  return docs.filter((service) => typeof service.salon === 'object' && service.salon.listed)
}, ['zuri-services-v1'], { tags: [directoryTag] })

export const getSalon = (slug: string) => unstable_cache(async () => {
  const salon = await findBySlug('salons', slug)
  if (!salon) return null
  const payload = await getPayloadClient()
  const { docs: reviews } = await payload.find({ collection: 'reviews', overrideAccess: false, where: { salon: { equals: salon.id } }, limit: 24, depth: 0, sort: '-createdAt' })
  return { salon, reviews }
}, ['zuri-salon-v1', slug], { tags: [directoryTag, detailTag('salons', slug)] })()

export const getService = (slug: string) => unstable_cache(async () => {
  const service = await findBySlug('services', slug)
  return service && typeof service.salon === 'object' && service.salon.listed ? { service, salon: service.salon } : null
}, ['zuri-service-v1', slug], { tags: [directoryTag, detailTag('services', slug)] })()
