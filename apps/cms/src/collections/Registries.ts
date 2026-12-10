import type { CollectionConfig } from 'payload'
import { bySiteField, isAdmin } from '../lib/access'

/**
 * Auto-registered content keys per page: what the site renders, with its type and in-code default.
 * Filled by the visual editor (via /api/registry) — never edited by hand. Powers the form view.
 */
export const Registries: CollectionConfig = {
  slug: 'registries',
  admin: { hidden: ({ user }) => (user as { role?: string } | null)?.role !== 'admin', group: 'Settings', useAsTitle: 'path' },
  access: { read: bySiteField(), create: ({ req }) => isAdmin(req), update: ({ req }) => isAdmin(req), delete: ({ req }) => isAdmin(req) },
  indexes: [{ fields: ['site', 'path'], unique: true }],
  fields: [
    { name: 'site', type: 'relationship', relationTo: 'sites', required: true, index: true },
    { name: 'path', type: 'text', required: true, index: true },
    { name: 'entries', type: 'json', defaultValue: [] },
  ],
}
