import type { CollectionConfig } from 'payload'
import { GLOBAL_PATH } from '@cms/protocol'
import { L } from '../i18n'
import { pageName } from '../lib/pageName'
import { bySiteField, isAdmin, isOwner } from '../lib/access'
import { revalidateSite } from '../hooks/revalidate'

/**
 * Content of one page of one site, as a flat key -> value map (see @cms/protocol).
 * The special path "__global" holds site-wide content (header, footer...).
 * Only values an editor changed are stored; everything else falls back to the defaults in the site's code.
 */
export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: L('Page', 'Página', 'Pagina'), plural: L('Pages', 'Páginas', 'Pagina’s') },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'site', '_status', 'updatedAt', 'editLink'],
    group: L('Content', 'Contenido', 'Inhoud'),
    description: L(
      'The pages of your websites you have changed. Click “Edit on the page” to change text and images right where they are.',
      'Las páginas de tus sitios que has cambiado. Pulsa «Editar en la página» para cambiar textos e imágenes allí mismo.',
      'De pagina’s van je websites die je hebt gewijzigd. Klik op “Op de pagina bewerken” om teksten en afbeeldingen direct te wijzigen.',
    ),
    hideAPIURL: true,
  },
  versions: { drafts: true, maxPerDoc: 50 },
  access: {
    read: bySiteField(),
    // version history follows the same per-site rule (Payload's default is "any signed-in user")
    readVersions: bySiteField('version.site'),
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
          // an empty or path-like title is shown as a readable name in the reader's language (see afterRead)
          if (data.title === p) data.title = ''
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
    {
      name: 'title',
      type: 'text',
      label: L('Page name', 'Nombre de la página', 'Paginanaam'),
      admin: {
        description: L(
          'Only shown here in the CMS, to find the page. Leave it as it is if you like.',
          'Solo se ve aquí en el CMS, para encontrar la página.',
          'Alleen zichtbaar hier in het CMS, om de pagina terug te vinden.',
        ),
      },
      hooks: {
        afterRead: [({ value, siblingData, req }) => (value && value !== siblingData?.path ? value : pageName(siblingData?.path, req?.i18n?.language))],
      },
    },
    {
      name: 'site',
      type: 'relationship',
      relationTo: 'sites',
      required: true,
      index: true,
      label: L('Website', 'Sitio web', 'Website'),
      access: { update: ({ req }) => isAdmin(req) },
      admin: { position: 'sidebar', allowCreate: false, allowEdit: false },
    },
    {
      name: 'path',
      type: 'text',
      required: true,
      defaultValue: '/',
      index: true,
      label: L('Web address', 'Dirección web', 'Webadres'),
      // only admins move pages; the editor creates pages with the right address automatically
      access: { update: ({ req }) => isAdmin(req) },
      admin: {
        position: 'sidebar',
        description: L(
          'Where the page is on the website: / is the home page, /about is www.yoursite.com/about.',
          'Dónde está la página en el sitio: / es la portada, /contacto es www.tusitio.com/contacto.',
          'Waar de pagina op de website staat: / is de homepage, /contact is www.jouwsite.nl/contact.',
        ),
      },
    },
    {
      name: 'visualEditor',
      type: 'ui',
      admin: { position: 'sidebar', components: { Field: '/components/OpenInVisualEditor#OpenInVisualEditor' } },
    },
    {
      name: 'editLink',
      type: 'ui',
      label: L(' ', ' ', ' '),
      admin: { components: { Cell: '/components/admin/EditVisuallyCell#EditVisuallyCell' } },
    },
    {
      name: 'content',
      type: 'json',
      label: L('Page content', 'Contenido de la página', 'Inhoud van de pagina'),
      defaultValue: {},
      admin: { components: { Field: '/components/ContentFields#ContentFields' } },
    },
  ],
}
