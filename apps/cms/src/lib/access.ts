import type { Access, PayloadRequest, Where } from 'payload'

/**
 * Roles
 * - admin:  the agency / developer. Every site, connection settings, all users.
 * - owner:  the client's lead. Edits their own sites and manages their own team (editors/owners on those sites).
 * - editor: edits content on the sites assigned to them. Nothing else.
 */
export type Role = 'admin' | 'owner' | 'editor'
type CmsUser = { id: string | number; role?: Role; sites?: (string | number | { id: string | number })[] | null }

export const asUser = (req: PayloadRequest) => req.user as unknown as CmsUser | null
export const isAdmin = (req: PayloadRequest) => asUser(req)?.role === 'admin'
export const isOwner = (req: PayloadRequest) => asUser(req)?.role === 'owner'
export const canManageTeam = (req: PayloadRequest) => isAdmin(req) || isOwner(req)

export function idsOf(sites: CmsUser['sites']): (string | number)[] {
  return (sites ?? []).map((s) => (typeof s === 'object' && s ? s.id : s))
}

export function userSiteIds(req: PayloadRequest): (string | number)[] {
  return idsOf(asUser(req)?.sites)
}

export function canAccessSite(req: PayloadRequest, siteId: string | number) {
  return isAdmin(req) || userSiteIds(req).some((id) => String(id) === String(siteId))
}

export const adminOnly: Access = ({ req }) => isAdmin(req)
export const loggedIn: Access = ({ req }) => !!req.user

/** Admins: everything. Others: only documents whose `site` is one of theirs. */
export const bySiteField =
  (field = 'site'): Access =>
  ({ req }) => {
    if (!req.user) return false
    if (isAdmin(req)) return true
    return { [field]: { in: userSiteIds(req) } } as Where
  }
