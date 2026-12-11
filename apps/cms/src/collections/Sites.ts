import type { CollectionConfig } from 'payload'
import { L } from '../i18n'
import { adminOnly, isAdmin, userSiteIds } from '../lib/access'

/** A website that uses the CMS. Nothing about a site's design lives here — only connection settings. */
export const Sites: CollectionConfig = {
  slug: 'sites',
  labels: { singular: L('Website', 'Sitio web', 'Website'), plural: L('Websites', 'Sitios web', 'Websites') },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'previewUrl'],
    group: L('Settings', 'Ajustes', 'Instellingen'),
    hideAPIURL: true,
    description: L(
      'Every website managed with this CMS. Adding one needs no code changes here: open it and follow “Connect this website”.',
      'Todos los sitios gestionados con este CMS. Añadir uno no requiere cambios aquí: ábrelo y sigue «Conectar este sitio web».',
      'Alle websites die met dit CMS worden beheerd. Een website toevoegen vraagt hier geen codewijziging: open hem en volg “Deze website koppelen”.',
    ),
    hidden: ({ user }) => (user as { role?: string } | null)?.role !== 'admin',
  },
  access: {
    read: ({ req }) => (isAdmin(req) ? true : req.user ? { id: { in: userSiteIds(req) } } : false),
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    { name: 'name', type: 'text', required: true, label: L('Name', 'Nombre', 'Naam') },
    {
      name: 'connect',
      type: 'ui',
      admin: { position: 'sidebar', components: { Field: '/components/admin/ConnectSite#ConnectSite' } },
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: L('Site ID', 'ID del sitio', 'Site-ID'),
      admin: { description: L('Short code the website uses to load its content, e.g. my-site.', 'Código corto con el que el sitio carga su contenido, p. ej. mi-sitio.', 'Korte code waarmee de website zijn inhoud laadt, bijv. mijn-site.') },
    },
    {
      name: 'previewUrl',
      type: 'text',
      required: true,
      label: L('Website address', 'Dirección del sitio', 'Adres van de website'),
      admin: { description: L('The address the editor opens, e.g. https://www.example.com', 'La dirección que abre el editor, p. ej. https://www.ejemplo.com', 'Het adres dat de editor opent, bijv. https://www.voorbeeld.nl') },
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
      label: L('Publishing webhook', 'Webhook de publicación', 'Publicatie-webhook'),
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
