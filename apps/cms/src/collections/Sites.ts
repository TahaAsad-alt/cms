import type { CollectionConfig } from 'payload'
import { adminOnly, isAdmin, userSiteIds } from '../lib/access'

/** A website that uses the CMS. Nothing about a site's design lives here — only connection settings. */
export const Sites: CollectionConfig = {
  slug: 'sites',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'slug', 'previewUrl'], group: 'Settings', hidden: ({ user }) => (user as { role?: string } | null)?.role !== 'admin' },
  access: {
    read: ({ req }) => (isAdmin(req) ? true : req.user ? { id: { in: userSiteIds(req) } } : false),
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Used by the SDK: <CmsProvider site="slug">' },
    },
    {
      name: 'previewUrl',
      type: 'text',
      required: true,
      admin: { description: 'Base URL the visual editor loads, e.g. http://localhost:3001 or https://www.example.com' },
    },
    {
      name: 'sectionNames',
      label: 'Section names',
      type: 'array',
      admin: {
        initCollapsed: true,
        description:
          'Optional friendly names for the visual editor\'s content tree. Key is a content key prefix, e.g. home.badideas or global.footer.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'key', type: 'text', required: true, admin: { width: '50%', placeholder: 'home.badideas' } },
            { name: 'name', type: 'text', required: true, admin: { width: '50%', placeholder: 'Bad Ideas podcast' } },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Publishing webhook',
      fields: [
        {
          name: 'revalidateUrl',
          type: 'text',
          access: { read: ({ req }) => isAdmin(req) },
          admin: { description: 'Called (POST) after publishing so the site refreshes. e.g. https://site.com/api/cms-revalidate' },
        },
        { name: 'revalidateSecret', type: 'text', access: { read: ({ req }) => isAdmin(req) }, admin: { description: 'Sent as the x-cms-secret header' } },
      ],
    },
  ],
}
