'use client'
import Link from 'next/link'
import React, { useCallback, useEffect, useState } from 'react'
import { pageName } from '../../lib/pageName'
import { api, GLOBAL_PATH, listPages, writePage, type PageDoc } from '../api'
import { useApp } from '../AppProvider'
import { ago } from '../strings'
import { Chip, hostOf, Icon, Shell, SitePicker, Spinner, TopBar } from '../ui'

export const editHref = (path: string, extra = '') => `/app/pages/edit?path=${encodeURIComponent(path)}${extra}`
export const docName = (p: PageDoc, lang: string, globalLabel: string) => (p.path === GLOBAL_PATH ? globalLabel : p.title && p.title !== p.path ? p.title : pageName(p.path, lang))
export const docHref = (p: PageDoc) => (p.path === GLOBAL_PATH ? editHref('/', '&scope=global') : editHref(p.path))

export function HomeScreen() {
  return (
    <Shell>
      <Home />
    </Shell>
  )
}

function Home() {
  const { me, site, t, toast, confirm, canManageTeam, install, promptInstall, standalone } = useApp()
  const [pages, setPages] = useState<PageDoc[] | null>(null)
  const [photos, setPhotos] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [howDismissed, setHowDismissed] = useState(true)

  const load = useCallback(async () => {
    if (!site) return
    setPages(null)
    const [ps, media] = await Promise.all([
      listPages(site.id).catch(() => [] as PageDoc[]),
      api<{ totalDocs: number }>(`/api/media?limit=1&depth=0&where[or][0][site][equals]=${site.id}&where[or][1][site][exists]=false`).catch(() => ({ totalDocs: 0 })),
    ])
    setPages(ps)
    setPhotos(media.totalDocs)
  }, [site])

  useEffect(() => {
    load()
    setHowDismissed(localStorage.getItem('cms-app:how') === '1')
  }, [load])

  if (!site) return null
  const hour = new Date().getHours()
  const hello = hour < 12 ? t('home.morning') : hour < 18 ? t('home.afternoon') : t('home.evening')
  const first = (me?.name || me?.email || '').split(/[\s@]/)[0]
  const waiting = (pages ?? []).filter((p) => p._status === 'draft')
  const recent = (pages ?? []).slice(0, 5)
  const pageCount = (pages ?? []).filter((p) => p.path !== GLOBAL_PATH).length

  const publishAll = async () => {
    if (!(await confirm({ title: t('home.publishAll'), body: t('home.publishAllConfirm', { n: waiting.length }), ok: t('home.publishAll') }))) return
    setBusy(true)
    try {
      for (const p of waiting) await writePage(site.id, p.path, p, p.content ?? {}, true)
      toast(t('home.publishedAll'))
      await load()
    } catch (e) {
      toast(t('ed.publishFailed', { msg: (e as Error).message }), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <TopBar title={`${hello}${first ? `, ${first}` : ''}`} right={<SitePicker />} />
      <div className="page">
        <section className="site-card">
          <div className="site-card-head">
            <span className="site-favicon">
              <Icon name="globe" size={20} />
            </span>
            <div>
              <h2>{site.name}</h2>
              <a href={site.previewUrl} target="_blank" rel="noreferrer">
                {hostOf(site.previewUrl)}
              </a>
            </div>
          </div>
          <div className="site-card-actions">
            <Link className="btn btn--primary" href={editHref('/')}>
              <Icon name="edit" size={17} /> {t('home.editHome')}
            </Link>
            <a className="btn" href={site.previewUrl} target="_blank" rel="noreferrer">
              <Icon name="external" size={16} /> {t('home.viewSite')}
            </a>
          </div>
        </section>

        <section className="stats">
          <Link href="/app/pages" className="stat">
            <b>{pages ? pageCount : '–'}</b>
            <span>{t('home.statPages')}</span>
          </Link>
          <Link href="/app/pages" className={`stat${waiting.length ? ' stat--warn' : ''}`}>
            <b>{pages ? waiting.length : '–'}</b>
            <span>{t('home.statWaiting')}</span>
          </Link>
          <Link href="/app/photos" className="stat">
            <b>{photos ?? '–'}</b>
            <span>{t('home.statPhotos')}</span>
          </Link>
        </section>

        {!howDismissed && (
          <section className="card how">
            <h3>
              <Icon name="sparkle" size={18} /> {t('home.howTitle')}
            </h3>
            <ol>
              <li>{t('home.how1')}</li>
              <li>{t('home.how2')}</li>
              <li>{t('home.how3')}</li>
            </ol>
            <button className="btn btn--small" onClick={() => (localStorage.setItem('cms-app:how', '1'), setHowDismissed(true))}>
              {t('home.gotIt')}
            </button>
          </section>
        )}

        {!pages ? (
          <Spinner />
        ) : waiting.length > 0 ? (
          <section>
            <div className="section-head">
              <div>
                <h2>{t('home.waitingTitle')}</h2>
                <p className="muted small">{t('home.waitingHint')}</p>
              </div>
              <button className="btn btn--primary btn--small" onClick={publishAll} disabled={busy}>
                {busy ? t('ed.publishing') : t('home.publishAll')}
              </button>
            </div>
            <div className="list list--card">
              {waiting.map((p) => (
                <Link key={String(p.id)} href={docHref(p)} className="row">
                  <span className="row-icon">
                    <Icon name={p.path === GLOBAL_PATH ? 'globe' : 'pages'} size={18} />
                  </span>
                  <span className="row-main">
                    <b>{docName(p, t.lang, t('pages.global'))}</b>
                    <small>{t('pages.edited', { ago: ago(t, p.updatedAt) })}</small>
                  </span>
                  <Chip tone="amber">{t('pages.changes')}</Chip>
                </Link>
              ))}
            </div>
          </section>
        ) : (
          pageCount > 0 && (
            <p className="all-live">
              <Icon name="check" size={18} /> {t('home.allLive')}
            </p>
          )
        )}

        <section>
          <h2 className="section-title">{t('home.quick')}</h2>
          <div className="quick">
            <Link href="/app/pages">
              <Icon name="pages" size={22} />
              <span>{t('home.qEdit')}</span>
            </Link>
            <Link href="/app/photos?upload=1">
              <Icon name="camera" size={22} />
              <span>{t('home.qPhotos')}</span>
            </Link>
            <Link href={editHref('/', '&scope=global')}>
              <Icon name="globe" size={22} />
              <span>{t('home.qGlobal')}</span>
            </Link>
            {canManageTeam && (
              <Link href="/app/team?invite=1">
                <Icon name="users" size={22} />
                <span>{t('home.qInvite')}</span>
              </Link>
            )}
          </div>
        </section>

        {pages && (
          <section>
            <h2 className="section-title">{t('home.recent')}</h2>
            {recent.length === 0 ? (
              <p className="muted">{t('home.nothingYet')}</p>
            ) : (
              <div className="list list--card">
                {recent.map((p) => (
                  <Link key={String(p.id)} href={docHref(p)} className="row">
                    <span className="row-icon">
                      <Icon name={p.path === GLOBAL_PATH ? 'globe' : 'pages'} size={18} />
                    </span>
                    <span className="row-main">
                      <b>{docName(p, t.lang, t('pages.global'))}</b>
                      <small>{t('pages.edited', { ago: ago(t, p.updatedAt) })}</small>
                    </span>
                    <Icon name="chevronRight" size={16} />
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {install && !standalone && (
          <section className="card install">
            <Icon name="download" size={22} />
            <div>
              <b>{t('home.install')}</b>
              <p className="muted small">{t('home.installHint')}</p>
            </div>
            <button className="btn btn--small btn--primary" onClick={promptInstall}>
              {t('home.install')}
            </button>
          </section>
        )}
      </div>
    </>
  )
}
