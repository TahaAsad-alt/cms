import type { Access, CollectionConfig, Where } from 'payload'
import { brand } from '../lib/brand'
import { canManageTeam, idsOf, isAdmin, isOwner, userSiteIds } from '../lib/access'

/** What an owner (client lead) can see/change: themselves + non-admin users on their sites. */
const teamScope = (req: Parameters<Access>[0]['req']): Where | boolean => {
  if (!req.user) return false
  if (isAdmin(req)) return true
  const self: Where = { id: { equals: req.user.id } }
  if (!isOwner(req)) return self
  return { or: [self, { and: [{ sites: { in: userSiteIds(req) } }, { role: { not_equals: 'admin' } }] }] }
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Team member', plural: 'Team' },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['name', 'email', 'role', 'sites'],
    group: 'Settings',
    description: 'People who can sign in. New members get an email to set their own password (when email is configured).',
    hidden: ({ user }) => !user || (user as { role?: string }).role === 'editor',
  },
  auth: {
    tokenExpiration: 60 * 60 * 12,
    maxLoginAttempts: 8,
    lockTime: 10 * 60 * 1000,
    forgotPassword: {
      // the same link is the invite for new members, so give them a week to open it
      expiration: 7 * 24 * 60 * 60 * 1000,
      generateEmailSubject: () => `Set your password for ${brand.name}`,
      generateEmailHTML: (args) => {
        const url = `${process.env.NEXT_PUBLIC_SERVER_URL || ''}/admin/reset/${args?.token}`
        return `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;color:#1c1917">
          <p>Hi${args?.user?.name ? ' ' + args.user.name : ''},</p>
          <p>Use the button below to set your password for <b>${brand.name}</b>. After that you can sign in and edit your website.</p>
          <p><a href="${url}" style="display:inline-block;background:#1c1917;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">Set password</a></p>
          <p style="color:#78716c;font-size:13px">If you didn't expect this email you can ignore it.</p>
        </div>`
      },
    },
  },
  access: {
    read: ({ req }) => teamScope(req),
    create: ({ req }) => canManageTeam(req),
    update: ({ req }) => teamScope(req),
    delete: ({ req }) => {
      if (isAdmin(req)) return true
      if (!isOwner(req) || !req.user) return false
      const w: Where = { and: [{ sites: { in: userSiteIds(req) } }, { role: { not_equals: 'admin' } }, { id: { not_equals: req.user.id } }] }
      return w
    },
  },
  hooks: {
    beforeChange: [
      // Owners can only hand out owner/editor roles, and only for their own sites.
      ({ data, req, originalDoc }) => {
        if (!req.user || isAdmin(req) || !data) return data
        if (isOwner(req)) {
          if (data.role === 'admin') data.role = originalDoc?.role === 'admin' ? 'admin' : 'editor'
          if (data.sites) {
            const mine = new Set(userSiteIds(req).map(String))
            data.sites = idsOf(data.sites).filter((id) => mine.has(String(id)))
          }
        }
        return data
      },
    ],
    afterOperation: [
      // Invite: email the new member a "set your password" link.
      async ({ operation, result, req }) => {
        if (operation === 'create' && process.env.SMTP_HOST && result && (result as { email?: string }).email) {
          try {
            await req.payload.forgotPassword({ collection: 'users', data: { email: (result as { email: string }).email }, req })
          } catch (e) {
            req.payload.logger.warn(`Invite email failed: ${(e as Error).message}`)
          }
        }
        return result
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text' },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      saveToJWT: true,
      options: [
        { label: 'Admin: agency (all sites and settings)', value: 'admin' },
        { label: 'Owner: client lead (their sites and team)', value: 'owner' },
        { label: 'Editor: edits content on assigned sites', value: 'editor' },
      ],
      access: { update: ({ req }) => canManageTeam(req), create: ({ req }) => canManageTeam(req) },
      admin: {
        description: 'Owners can add and remove editors for their own sites. Only admins can change site connection settings.',
      },
    },
    {
      name: 'sites',
      type: 'relationship',
      relationTo: 'sites',
      hasMany: true,
      saveToJWT: true,
      filterOptions: ({ req }) => (isAdmin(req) ? true : { id: { in: userSiteIds(req) } }),
      admin: { description: 'Sites this person can edit. Admins can edit every site.' },
      access: { update: ({ req }) => canManageTeam(req), create: ({ req }) => canManageTeam(req) },
    },
  ],
}
