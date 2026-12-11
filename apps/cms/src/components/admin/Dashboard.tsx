import type { AdminViewServerProps } from 'payload'
import Link from 'next/link'
import React from 'react'
import { GLOBAL_PATH } from '@cms/protocol'
import { timeAgo, translator } from '../../i18n'
import { brand } from '../../lib/brand'
import { Icon } from './icons'

type Props = Partial<AdminViewServerProps> & { payload?: AdminViewServerProps['payload']; user?: unknown }

const edit = (site: string | number, path: string) => `/admin/visual-editor?site=${site}&path=${encodeURIComponent(path === GLOBAL_PATH ? '/' : path)}`

/**
 * Home screen. Built around the one thing people come here to do: open a page and change it.
 */
export async function CmsDashboard(props: Props) {
  const payload = props.payload ?? props.initPageResult?.req.payload
  const user = (props.user ?? props.initPageResult?.req.user) as { id: string | number; name?: string; email?: string; role?: string } | null
  if (!payload || !user) return null
  const req = props.initPageResult?.req
  const t = translator(props.i18n?.language ?? req?.i18n?.language)
  const ago = (d?: string | null) => timeAgo(t, d)
  // pass req so page names come out in the reader's language
  const opts = { user, overrideAccess: false, depth: 0, ...(req ? { req } : {}) } as const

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
  const greet = t(hour < 12 ? 'dash.morning' : hour < 18 ? 'dash.afternoon' : 'dash.evening')
  const isAdmin = user.role === 'admin'
  const users = isAdmin ? await payload.count({ collection: 'users', ...opts }) : null

  const checklist = [
    { ok: (process.env.DATABASE_URL || '').startsWith('postgres'), label: t('dash.check.db'), hint: 'DATABASE_URL=postgres://…' },
    { ok: !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.S3_BUCKET), label: t('dash.check.storage'), hint: 'BLOB_READ_WRITE_TOKEN or S3_BUCKET…' },
    { ok: !!process.env.SMTP_HOST, label: t('dash.check.email'), hint: 'SMTP_HOST, SMTP_USER…' },
    { ok: !!process.env.CMS_BRAND_NAME, label: t('dash.check.brand'), hint: 'CMS_BRAND_NAME, CMS_BRAND_LOGO_URL' },
    { ok: sites.docs.every((s) => !!s.revalidateUrl), label: t('dash.check.webhook'), hint: `${t('nav.sites')} → Publishing webhook` },
    { ok: (users?.totalDocs ?? 0) > 1, label: t('dash.check.clients'), hint: `${t('nav.team')} → ${t('invite.title')}` },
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
              ? pending.length === 1
                ? t('dash.pendingOne')
                : t('dash.pendingMany', { n: pending.length })
              : t('dash.allLive', { name: sites.docs.length === 1 ? sites.docs[0].name : t('dash.yourSites') })}
          </p>
        </div>
        <Link href="/admin/visual-editor" className="cms-btn cms-btn--primary">
          <Icon name="pen" size={16} /> {t('dash.openEditor')}
        </Link>
      </header>

      <ol className="cms-steps">
        <li>
          <b>1</b>
          <span>
            <strong>{t('dash.step1')}</strong>
            <small>{t('dash.step1Hint')}</small>
          </span>
        </li>
        <li>
          <b>2</b>
          <span>
            <strong>{t('dash.step2')}</strong>
            <small>{t('dash.step2Hint')}</small>
          </span>
        </li>
        <li>
          <b>3</b>
          <span>
            <strong>{t('dash.step3')}</strong>
            <small>{t('dash.step3Hint')}</small>
          </span>
        </li>
      </ol>

      <section className="cms-section">
        <div className="cms-section__head">
          <h2>{t('dash.sites')}</h2>
        </div>
        {sites.docs.length === 0 && <p className="cms-muted">{isAdmin ? t('dash.noSitesAdmin') : t('dash.noSites')}</p>}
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
                    <dt>{t('dash.editedPages')}</dt>
                    <dd>{pages.filter((p) => p.path !== GLOBAL_PATH).length}</dd>
                  </div>
                  <div>
                    <dt>{t('dash.notPublished')}</dt>
                    <dd className={changes ? 'is-warn' : ''}>{changes}</dd>
                  </div>
                  <div>
                    <dt>{t('dash.lastEdit')}</dt>
                    <dd>{ago(pages[0]?.updatedAt)}</dd>
                  </div>
                </dl>
                <div className="cms-site__actions">
                  <Link href={edit(s.id, '/')} className="cms-btn cms-btn--primary">
                    {t('dash.editSite')}
                  </Link>
                  <Link href={`/admin/collections/pages?where[site][equals]=${s.id}`} className="cms-btn">
                    {t('dash.allPages')}
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="cms-section">
        <div className="cms-section__head">
          <h2>{t('dash.recent')}</h2>
          <Link href="/admin/collections/pages" className="cms-link">
            {t('dash.viewAll')} <Icon name="arrow" size={14} />
          </Link>
        </div>
        {latest.docs.length === 0 ? (
          <p className="cms-muted">{t('dash.nothingYet')}</p>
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
                      <b>{p.title || p.path}</b>
                      <small className="cms-muted">
                        {siteById.get(String(siteId))?.name} · {p.path === GLOBAL_PATH ? t('dash.everyPage') : p.path}
                      </small>
                    </span>
                  </span>
                  <span className={`cms-status cms-status--${st}`}>{t(st === 'live' ? 'dash.live' : st === 'changes' ? 'dash.changes' : 'dash.draft')}</span>
                  <span className="cms-muted">{ago(p.updatedAt)}</span>
                  <span className="cms-table__actions">
                    <Link href={edit(siteId!, p.path)} className="cms-pill-btn">
                      {t('page.editVisually')}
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
          <h2>{t('dash.media')}</h2>
          <Link href="/admin/collections/media/create" className="cms-btn">
            <Icon name="upload" size={15} /> {t('dash.upload')}
          </Link>
        </div>
        {media.docs.length === 0 ? (
          <p className="cms-muted">{t('dash.mediaEmpty')}</p>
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
            <h2>{t('dash.checklist')}</h2>
            <span className="cms-muted">{t('dash.adminsOnly')}</span>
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
