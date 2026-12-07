import type { CollectionConfig } from 'payload'
import { refreshDirectory, removeFromDirectory } from '../lib/zuri-cache'

import { createFolderField, createTagField } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    createFolderField({ relationTo: 'folders' }),
    createTagField({ relationTo: 'tags' }),
  ],
  upload: true,
  hooks: { afterChange: [refreshDirectory], afterDelete: [removeFromDirectory] },
}
