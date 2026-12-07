import { revalidateTag } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

export const directoryTag = 'zuri-directory'
export const detailTag = (collection: string, slug: string) => `zuri:${collection}:${slug}`

function invalidate(collection: string, ...slugs: unknown[]) {
  const tags = [directoryTag, ...slugs.filter((s): s is string => typeof s === 'string').map((s) => detailTag(collection, s))]
  for (const tag of tags) {
    try {
      revalidateTag(tag, { expire: 0 })
    } catch (error) {
      // The standalone Payload CLI has no Next request cache.
      if (!(error instanceof Error && error.message.includes('static generation store missing'))) throw error
    }
  }
}

export const refreshDirectory: CollectionAfterChangeHook = ({ collection, doc, previousDoc }) => {
  invalidate(collection.slug, doc.slug, previousDoc?.slug)
  return doc
}
export const removeFromDirectory: CollectionAfterDeleteHook = ({ collection, doc }) => {
  invalidate(collection.slug, doc.slug)
  return doc
}
