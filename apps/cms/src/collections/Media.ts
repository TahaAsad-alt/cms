import type { CollectionConfig } from 'payload'
import { L } from '../i18n'
import { bySiteField, loggedIn } from '../lib/access'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: L('Image', 'Imagen', 'Afbeelding'), plural: L('Images', 'Imágenes', 'Afbeeldingen') },
  admin: {
    group: L('Content', 'Contenido', 'Inhoud'),
    defaultColumns: ['filename', 'alt', 'site', 'updatedAt'],
    hideAPIURL: true,
    description: L(
      'Every image you can use on your websites. Upload here or straight from the page editor.',
      'Todas las imágenes que puedes usar en tus sitios. Súbelas aquí o directamente desde el editor.',
      'Alle afbeeldingen die je op je websites kunt gebruiken. Upload ze hier of direct vanuit de editor.',
    ),
  },
  access: {
    read: () => true, // files are public on the sites anyway
    create: loggedIn,
    update: bySiteField(),
    delete: bySiteField(),
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      label: L('Describe the image', 'Describe la imagen', 'Beschrijf de afbeelding'),
      admin: {
        description: L(
          'Read aloud to blind visitors and used by Google. e.g. “Volunteers planting trees in a park”.',
          'Se lee en voz alta a visitantes ciegos y la usa Google. P. ej. «Voluntarios plantando árboles en un parque».',
          'Wordt voorgelezen aan blinde bezoekers en gebruikt door Google. Bijv. “Vrijwilligers die bomen planten in een park”.',
        ),
      },
    },
    {
      name: 'site',
      type: 'relationship',
      relationTo: 'sites',
      index: true,
      label: L('Website', 'Sitio web', 'Website'),
      admin: { position: 'sidebar', allowCreate: false },
    },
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
