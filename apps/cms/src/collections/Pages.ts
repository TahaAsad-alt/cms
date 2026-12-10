import type { CollectionConfig } from 'payload'
import { GLOBAL_PATH } from '@cms/protocol'
import { bySiteField, isAdmin, isOwner } from '../lib/access'
import { revalidateSite } from '../hooks/revalidate'

/**
 * Content of one page of one site, as a flat key -> value map (see @cms/protocol).
 * The special path "__global" holds site-wide content (header, footer...).
 * Only values an editor changed are stored; everything else falls back to the defaults in the site's code.
 */
export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'site', 'path', '_status', 'updatedAt', 'editLink'],
    group: 'Content',
    description: 'Every page of your sites. Click “Edit visually” to change text and images right on the page.',
    hideAPIURL: true,
  },
  versions: { drafts: true, maxPerDoc: 50 },
  access: {
    read: bySiteField(),
    create: bySiteField(),
    update: bySiteField(),
    delete: (args) => (isAdmin(args.req) ? true : isOwner(args.req) ? bySiteField()(args) : false),
  },
  indexes: [{ fields: ['site', 'path'], unique: true }],
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && typeof data.path === 'string') {
          let p = data.path.trim()
          if (p !== GLOBAL_PATH && !p.startsWith('/')) p = '/' + p
          if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1)
          data.path = p
          if (!data.title) data.title = p === GLOBAL_PATH ? 'Global (header & footer)' : p
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        if (doc._status === 'published') await revalidateSite(req, doc.site, doc.path)
        return doc
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        await revalidateSite(req, doc.site, doc.path)
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text' },
    { name: 'site', type: 'relationship', relationTo: 'sites', required: true, index: true, admin: { position: 'sidebar' } },
    {
      name: 'path',
      type: 'text',
      required: true,
      defaultValue: '/',
      index: true,
      admin: { position: 'sidebar', description: `URL path, e.g. / or /about. "${GLOBAL_PATH}" = site-wide content.` },
    },
    {
      name: 'visualEditor',
      type: 'ui',
      admin: { position: 'sidebar', components: { Field: '/components/OpenInVisualEditor#OpenInVisualEditor' } },
    },
    {
      name: 'editLink',
      type: 'ui',
      label: ' ',
      admin: { components: { Cell: '/components/admin/EditVisuallyCell#EditVisuallyCell' } },
    },
    {
      name: 'content',
      type: 'json',
      defaultValue: {},
      admin: { components: { Field: '/components/ContentFields#ContentFields' } },
    },
  ],
}
