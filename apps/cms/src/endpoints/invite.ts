import crypto from 'crypto'
import type { Endpoint } from 'payload'
import { canManageTeam } from '../lib/access'

const emailOn = () => !!process.env.SMTP_HOST

/** A temporary password nobody needs to remember: the invite email lets people choose their own. */
const tempPassword = () => crypto.randomBytes(9).toString('base64url')

/**
 * POST /api/invite  { name, email, role, sites }
 * Adds a team member without asking the inviter for a password. The Users afterOperation hook emails
 * them a "choose your password" link. Without email set up, the temporary password is returned once
 * so the inviter can pass it on. Access rules of the Users collection still apply (owners can only
 * invite editors/owners to their own sites).
 */
export const inviteEndpoint: Endpoint = {
  path: '/invite',
  method: 'post',
  handler: async (req) => {
    if (!req.user || !canManageTeam(req)) return Response.json({ error: 'forbidden' }, { status: 403 })
    const body = (await req.json?.()) as { name?: string; email?: string; role?: string; sites?: (string | number)[] }
    const email = body?.email?.trim().toLowerCase()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 })
    const role = (['admin', 'owner', 'editor'] as const).find((r) => r === body.role) ?? 'editor'
    const password = tempPassword()
    try {
      await req.payload.create({
        collection: 'users',
        data: { email, name: body.name?.trim() || undefined, role, sites: (body.sites ?? []).map((s) => Number(s) || s) as number[], password },
        req,
        overrideAccess: false,
      })
    } catch (e) {
      const msg = (e as { data?: { errors?: { message?: string }[] }; message?: string }).data?.errors?.[0]?.message ?? (e as Error).message
      return Response.json({ error: msg }, { status: 400 })
    }
    return Response.json(emailOn() ? { ok: true, emailed: true } : { ok: true, emailed: false, password })
  },
}

/** POST /api/resend-invite  { id } — emails a fresh "choose your password" link. */
export const resendInviteEndpoint: Endpoint = {
  path: '/resend-invite',
  method: 'post',
  handler: async (req) => {
    if (!req.user || !canManageTeam(req)) return Response.json({ error: 'forbidden' }, { status: 403 })
    if (!emailOn()) return Response.json({ error: 'Email is not set up on this CMS.' }, { status: 400 })
    const body = (await req.json?.()) as { id?: string | number }
    if (!body?.id) return Response.json({ error: 'bad request' }, { status: 400 })
    // findByID with the caller's access: owners only reach people on their own sites
    const member = await req.payload.findByID({ collection: 'users', id: body.id, req, overrideAccess: false, depth: 0 }).catch(() => null)
    if (!member?.email) return Response.json({ error: 'not found' }, { status: 404 })
    await req.payload.forgotPassword({ collection: 'users', data: { email: member.email }, req })
    return Response.json({ ok: true })
  },
}

/** GET /api/email-status — lets the invite form say whether an email will go out. */
export const emailStatusEndpoint: Endpoint = {
  path: '/email-status',
  method: 'get',
  handler: async (req) => {
    if (!req.user) return Response.json({ error: 'unauthorized' }, { status: 401 })
    return Response.json({ email: emailOn() })
  },
}
