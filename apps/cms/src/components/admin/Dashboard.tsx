import type { AdminViewServerProps } from 'payload'
import Link from 'next/link'
import React from 'react'
import { GLOBAL_PATH } from '@cms/protocol'
import { brand } from '../../lib/brand'
import { Icon } from './icons'

type Props = Partial<AdminViewServerProps> & { payload?: AdminViewServerProps['payload']; user?: unknown }

const ago = (d?: string | null) => {
  if (!d) return '—'
  const s = (Date.now() - new Date(d).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`
  return new Date(d).toLocaleDateString()
}

const edit = (site: string | number, path: string) => `/admin/visual-editor?site=${site}&path=${encodeURIComponent(path === GLOBAL_PATH ? '/' : path)}`

/**
 * Home screen. Built around the one thing people come here to do: open a page and change it.
 */
export async function CmsDashboard(props: Props) {
  const payload = props.payload ?? props.initPageResult?.req.payload
  const user = (props.user ?? props.initPageResult?.req.user) as { id: string | number; name?: string; email?: string; role?: string } | null
  if (!payload || !user) return null
  const opts = { user, overrideAccess: false, depth: 0 } as const

  const [sites, latest, published, media] = await Promise.all([
    payload.find({ collection: 'sites', ...opts, limit: 50, sort: 'name' }),
    payload.find({ collection: 'pages', ...opts, limit: 200, draft: true, sort: '-updatedAt' }),
    payload.find({ collection: 'pages', ...opts, limit: 200, draft: false, select: { _status: true } }),
    payload.find({ collection: 'media', ...opts, limit: 8, sort: '-createdAt' }),
  ])
  const livePublished = new Set(published.docs.filter((d) => d._status === 'published').map((d) => String(d.id)))
  const siteById = new Map(sites.docs.map((s) => [String(s.id), s]))
  const status = (p: (typeof latest.docs)[number]) =>
    p._status === 'published' ? 'live' : livePublished.has(String(p.id)) ? 'changes' : 'draft'
  const pending = latest.docs.filter((p) => status(p) !== 'live')
  const firstName = (user.name || user.email?.split('@')[0] || '').split(' ')[0]
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const isAdmin = user.role === 'admin'
  const users = isAdmin ? await payload.count({ collection: 'users', ...opts }) : null

  const checklist = [
    { ok: (process.env.DATABASE_URL || '').startsWith('postgres'), label: 'Production database (Postgres)', hint: 'DATABASE_URL=postgres://…' },
    { ok: !!process.env.S3_BUCKET, label: 'Cloud media storage (S3/R2)', hint: 'S3_BUCKET, S3_ACCESS_KEY_ID…' },
    { ok: !!process.env.SMTP_HOST, label: 'Email for invites & password resets', hint: 'SMTP_HOST, SMTP_USER…' },
    { ok: !!process.env.CMS_BRAND_NAME, label: 'Client branding', hint: 'CMS_BRAND_NAME, CMS_BRAND_LOGO_URL' },
    { ok: sites.docs.every((s) => !!s.revalidateUrl), label: 'Publish webhook on every site', hint: 'Sites & connections → Publishing webhook' },
    { ok: (users?.totalDocs ?? 0) > 1, label: 'Client accounts created', hint: 'Team → Create (role: Owner)' },
  ]

  return (
    <div className="cms-dash">
      <header className="cms-dash__head">
        <div>
          <h1 className="cms-display">
            {greet}
            {firstName ? `, ${firstName}` : ''}
          </h1>
          <p className="cms-muted">
            {pending.length
              ? `${pending.length} page${pending.length > 1 ? 's have' : ' has'} changes that aren't live yet.`
              : `Everything on ${sites.docs.length === 1 ? sites.docs[0].name : 'your sites'} is published.`}
          </p>
        </div>
        <Link href="/admin/visual-editor" className="cms-btn cms-btn--primary">
          <Icon name="pen" size={16} /> Open visual editor
        </Link>
      </header>

      <ol className="cms-steps">
        <li>
          <b>1</b>
          <span>
            <strong>Open a page</strong>
            <small>Pick a site and page below</small>
          </span>
        </li>
        <li>
          <b>2</b>
          <span>
            <strong>Click anything to change it</strong>
            <small>Text, images, links, cards. Changes save as you go</small>
          </span>
        </li>
        <li>
          <b>3</b>
          <span>
            <strong>Publish</strong>
            <small>Visitors see it within seconds</small>
          </span>
        </li>
      </ol>

      <section className="cms-section">
        <div className="cms-section__head">
          <h2>Your sites</h2>
        </div>
        {sites.docs.length === 0 && <p className="cms-muted">No sites yet. {isAdmin ? 'Add one under Sites & connections.' : 'Ask your admin to give you access to a site.'}</p>}
        <div className="cms-sites">
          {sites.docs.map((s) => {
            const pages = latest.docs.filter((p) => String(typeof p.site === 'object' ? p.site?.id : p.site) === String(s.id))
            const changes = pages.filter((p) => status(p) !== 'live').length
            let host = s.previewUrl
            try {
              host = new URL(s.previewUrl).host
            } catch {}
            return (
              <article key={s.id} className="cms-site">
                <div className="cms-site__top">
                  <span className="cms-site__mark">{s.name.charAt(0)}</span>
                  <div>
                    <h3>{s.name}</h3>
                    <a href={s.previewUrl} target="_blank" rel="noreferrer" className="cms-muted cms-site__url">
                      {host} <Icon name="external" size={12} />
                    </a>
                  </div>
                </div>
                <dl className="cms-site__stats">
                  <div>
                    <dt>Edited pages</dt>
                    <dd>{pages.filter((p) => p.path !== GLOBAL_PATH).length}</dd>
                  </div>
                  <div>
                    <dt>Not published</dt>
                    <dd className={changes ? 'is-warn' : ''}>{changes}</dd>
                  </div>
                  <div>
                    <dt>Last edit</dt>
                    <dd>{ago(pages[0]?.updatedAt)}</dd>
                  </div>
                </dl>
                <div className="cms-site__actions">
                  <Link href={edit(s.id, '/')} className="cms-btn cms-btn--primary">
                    Edit site
                  </Link>
                  <Link href={`/admin/collections/pages?where[site][equals]=${s.id}`} className="cms-btn">
                    All pages
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="cms-section">
        <div className="cms-section__head">
          <h2>Recently edited</h2>
          <Link href="/admin/collections/pages" className="cms-link">
            View all <Icon name="arrow" size={14} />
          </Link>
        </div>
        {latest.docs.length === 0 ? (
          <p className="cms-muted">Nothing edited yet. Open the visual editor and click any text on the page to start.</p>
        ) : (
          <div className="cms-table">
            {latest.docs.slice(0, 8).map((p) => {
              const siteId = typeof p.site === 'object' ? p.site?.id : p.site
              const st = status(p)
              return (
                <div key={p.id} className="cms-table__row">
                  <span className="cms-table__title">
                    <Icon name="pages" size={16} />
                    <span>
                      <b>{p.path === GLOBAL_PATH ? 'Header & footer' : p.title || p.path}</b>
                      <small className="cms-muted">
                        {siteById.get(String(siteId))?.name} · {p.path === GLOBAL_PATH ? 'every page' : p.path}
                      </small>
                    </span>
                  </span>
                  <span className={`cms-status cms-status--${st}`}>{st === 'live' ? 'Live' : st === 'changes' ? 'Unpublished changes' : 'Draft'}</span>
                  <span className="cms-muted">{ago(p.updatedAt)}</span>
                  <span className="cms-table__actions">
                    <Link href={edit(siteId!, p.path)} className="cms-pill-btn">
                      Edit visually
                    </Link>
                    <Link href={`/admin/collections/pages/${p.id}`} className="cms-link cms-link--quiet">
                      Form
                    </Link>
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section className="cms-section">
        <div className="cms-section__head">
          <h2>Media library</h2>
          <Link href="/admin/collections/media/create" className="cms-btn">
            <Icon name="upload" size={15} /> Upload
          </Link>
        </div>
        {media.docs.length === 0 ? (
          <p className="cms-muted">Images you upload appear here, and in the image picker of the visual editor.</p>
        ) : (
          <div className="cms-media">
            {media.docs.map((m) => (
              <Link key={m.id} href={`/admin/collections/media/${m.id}`} className="cms-media__tile" title={m.filename ?? ''}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.sizes?.sm?.url || m.url || ''} alt={m.alt ?? ''} />
              </Link>
            ))}
          </div>
        )}
      </section>

      {isAdmin && (
        <section className="cms-section">
          <div className="cms-section__head">
            <h2>Handover checklist</h2>
            <span className="cms-muted">Only admins see this</span>
          </div>
          <ul className="cms-check">
            {checklist.map((c) => (
              <li key={c.label} className={c.ok ? 'is-ok' : ''}>
                <span className="cms-check__dot">{c.ok && <Icon name="check" size={13} />}</span>
                <span>
                  <b>{c.label}</b>
                  {!c.ok && <small className="cms-muted">{c.hint}</small>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="cms-muted cms-dash__foot">{brand.name}</p>
    </div>
  )
}
