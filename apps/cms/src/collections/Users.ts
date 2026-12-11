import type { Access, CollectionConfig, Where } from 'payload'
import { L } from '../i18n'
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
  labels: { singular: L('Team member', 'Miembro del equipo', 'Teamlid'), plural: L('Team', 'Equipo', 'Team') },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['name', 'email', 'role', 'sites'],
    group: 'Settings',
    description: L(
      'People who can sign in. Use “Invite someone” to add a person: they get an email to choose their own password.',
      'Personas que pueden entrar. Usa «Invitar a alguien» para añadir a una persona: recibirá un correo para elegir su contraseña.',
      'Mensen die kunnen inloggen. Gebruik “Iemand uitnodigen” om iemand toe te voegen: diegene krijgt een e-mail om zelf een wachtwoord te kiezen.',
    ),
    components: { beforeListTable: ['/components/admin/InviteMember#InviteMember'] },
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
    {
      name: 'resendInvite',
      type: 'ui',
      admin: { position: 'sidebar', components: { Field: '/components/admin/InviteMember#ResendInvite' } },
    },
    { name: 'name', type: 'text', label: L('Name', 'Nombre', 'Naam') },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      saveToJWT: true,
      label: L('Role', 'Rol', 'Rol'),
      options: [
        { label: L('Admin: everything, including website settings', 'Administrador: todo, incluida la configuración de los sitios', 'Beheerder: alles, ook de website-instellingen'), value: 'admin' },
        { label: L('Owner: edits their websites and manages the team', 'Propietario: edita sus sitios y gestiona el equipo', 'Eigenaar: bewerkt de eigen websites en beheert het team'), value: 'owner' },
        { label: L('Editor: changes text and images', 'Editor: cambia textos e imágenes', 'Redacteur: wijzigt teksten en afbeeldingen'), value: 'editor' },
      ],
      access: { update: ({ req }) => canManageTeam(req), create: ({ req }) => canManageTeam(req) },
      admin: {
        description: L(
          'Owners can add and remove people on their own websites. Only admins can change website settings.',
          'Los propietarios pueden añadir y quitar personas en sus sitios. Solo los administradores cambian la configuración.',
          'Eigenaren kunnen mensen toevoegen en verwijderen op hun eigen websites. Alleen beheerders wijzigen de instellingen.',
        ),
      },
    },
    {
      name: 'sites',
      type: 'relationship',
      relationTo: 'sites',
      hasMany: true,
      saveToJWT: true,
      filterOptions: ({ req }) => (isAdmin(req) ? true : { id: { in: userSiteIds(req) } }),
      label: L('Websites', 'Sitios web', 'Websites'),
      admin: {
        allowCreate: false,
        description: L(
          'The websites this person can edit. Admins can edit every website.',
          'Los sitios web que esta persona puede editar. Los administradores pueden editarlos todos.',
          'De websites die deze persoon kan bewerken. Beheerders kunnen alle websites bewerken.',
        ),
      },
      access: { update: ({ req }) => canManageTeam(req), create: ({ req }) => canManageTeam(req) },
    },
  ],
}
