import type { CollectionConfig } from 'payload'
import { bySiteField, loggedIn } from '../lib/access'

export const Media: CollectionConfig = {
  slug: 'media',
  admin: { group: 'Content', defaultColumns: ['filename', 'alt', 'site', 'updatedAt'] },
  access: {
    read: () => true, // files are public on the sites anyway
    create: loggedIn,
    update: bySiteField(),
    delete: bySiteField(),
  },
  fields: [
    { name: 'alt', type: 'text' },
    { name: 'site', type: 'relationship', relationTo: 'sites', index: true, admin: { position: 'sidebar' } },
  ],
  upload: {
    staticDir: 'media',
    mimeTypes: ['image/*'],
    focalPoint: true,
    imageSizes: [
      { name: 'sm', width: 640 },
      { name: 'md', width: 1280 },
      { name: 'lg', width: 1920 },
    ],
    adminThumbnail: 'sm',
  },
}
