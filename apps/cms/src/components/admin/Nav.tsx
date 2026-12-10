import { NavWrapper } from '@payloadcms/next/client'
import type { PayloadRequest, ServerProps } from 'payload'
import React from 'react'
import { brand } from '../../lib/brand'
import { BrandMark } from './Brand'
import { NavLinks, type NavEntry } from './NavLinks'

type Props = ServerProps & { req?: PayloadRequest }

/**
 * Sidebar. Task-first: what an editor does every day (edit pages, swap images) is on top;
 * setup and team management sit below a divider and only show for people who can use them.
 */
export async function CmsNav(props: Props) {
  const { payload, user } = props
  if (!payload || !user) return null
  const role = (user as { role?: string }).role ?? 'editor'
  const asUser = { user, overrideAccess: false } as const

  const [sites, pagesLatest, media] = await Promise.all([
    payload.find({ collection: 'sites', ...asUser, depth: 0, limit: 50, sort: 'name' }),
    payload.find({ collection: 'pages', ...asUser, depth: 0, limit: 500, draft: true, select: { site: true, _status: true } }),
    payload.count({ collection: 'media', ...asUser }),
  ])
  const pagesBySite = new Map<string, number>()
  for (const p of pagesLatest.docs) {
    const id = String(typeof p.site === 'object' ? p.site?.id : p.site)
    pagesBySite.set(id, (pagesBySite.get(id) ?? 0) + 1)
  }
  const drafts = pagesLatest.docs.filter((p) => p._status === 'draft').length

  const entries: NavEntry[] = [
    { type: 'link', href: '/admin', label: 'Dashboard', icon: 'home', exact: true },
    { type: 'link', href: '/admin/visual-editor', label: 'Visual editor', icon: 'pen' },
    {
      type: 'group',
      label: 'Pages',
      icon: 'pages',
      children: [
        { href: '/admin/collections/pages', label: 'All pages', count: pagesLatest.totalDocs, exact: true },
        { href: '/admin/collections/pages?where[_status][equals]=draft', label: 'Not published', count: drafts, matchQuery: true },
        ...sites.docs.map((s) => ({
          href: `/admin/collections/pages?where[site][equals]=${s.id}`,
          label: s.name,
          count: pagesBySite.get(String(s.id)) ?? 0,
          matchQuery: true,
        })),
      ],
    },
    { type: 'link', href: '/admin/collections/media', label: 'Media library', icon: 'image', count: media.totalDocs },
    { type: 'divider' },
  ]
  if (role === 'admin' || role === 'owner') entries.push({ type: 'link', href: '/admin/collections/users', label: 'Team', icon: 'users' })
  if (role === 'admin') {
    entries.push({ type: 'link', href: '/admin/collections/sites', label: 'Sites & connections', icon: 'globe' })
    entries.push({ type: 'link', href: '/admin/collections/registries', label: 'Content registry', icon: 'database' })
  }
  entries.push({ type: 'link', href: '/admin/account', label: 'My account', icon: 'settings' })
  if (brand.supportUrl) entries.push({ type: 'link', href: brand.supportUrl, label: 'Support', icon: 'help', badge: 'Online', external: true })
  entries.push({ type: 'divider' })
  for (const s of sites.docs.slice(0, 3)) {
    entries.push({ type: 'link', href: s.previewUrl, label: sites.docs.length > 1 ? `Open ${s.name}` : 'Open live site', icon: 'external', external: true })
  }

  const u = user as { name?: string; email?: string }
  return (
    <NavWrapper baseClass="nav">
      <nav className="nav__wrap cms-nav">
        <div className="cms-nav__brand">
          <BrandMark size={30} />
          <span className="cms-nav__brand-name">{brand.name}</span>
        </div>
        <NavLinks entries={entries} />
        <div className="cms-nav__user">
          <span className="cms-nav__avatar">{(u.name || u.email || '?').charAt(0).toUpperCase()}</span>
          <span className="cms-nav__who">
            <b>{u.name || u.email?.split('@')[0]}</b>
            <small>{role === 'admin' ? 'Admin' : role === 'owner' ? 'Owner' : 'Editor'}</small>
          </span>
          <a href="/admin/logout" className="cms-nav__logout" title="Log out" aria-label="Log out">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
            </svg>
          </a>
        </div>
      </nav>
    </NavWrapper>
  )
}
