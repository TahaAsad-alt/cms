'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'
import { pageName } from '../../lib/pageName'
import { GLOBAL_PATH, listPages, type PageDoc } from '../api'
import { useApp } from '../AppProvider'
import { ago } from '../strings'
import { Chip, Empty, Field, Icon, SearchBox, Sheet, Shell, SitePicker, Spinner, TopBar } from '../ui'
import { docName, editHref } from './HomeScreen'

export function PagesScreen() {
  return (
    <Shell>
      <Pages />
    </Shell>
  )
}

function Pages() {
  const { site, t } = useApp()
  const router = useRouter()
  const [pages, setPages] = useState<PageDoc[] | null>(null)
  const [q, setQ] = useState('')
  const [other, setOther] = useState(false)
  const [addr, setAddr] = useState('')

  useEffect(() => {
    if (!site) return
    setPages(null)
    listPages(site.id)
      .then(setPages)
      .catch(() => setPages([]))
  }, [site])

  if (!site) return null
  const global = pages?.find((p) => p.path === GLOBAL_PATH)
  let list = (pages ?? []).filter((p) => p.path !== GLOBAL_PATH)
  // the home page is always there, even before anyone edits it
  if (pages && !list.some((p) => p.path === '/')) list = [{ id: 'home', path: '/' } as PageDoc, ...list]
  const query = q.trim().toLowerCase()
  const shown = list
    .filter((p) => !query || `${docName(p, t.lang, '')} ${p.path}`.toLowerCase().includes(query))
    .sort((a, b) => (a.path === '/' ? -1 : b.path === '/' ? 1 : (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')))

  const openOther = () => {
    const p = addr.trim()
    if (!p) return
    let path = p
    try {
      // a full address pasted from the browser works too
      if (/^https?:/.test(p)) path = new URL(p).pathname
    } catch {}
    if (!path.startsWith('/')) path = `/${path}`
    setOther(false)
    router.push(editHref(path))
  }

  const status = (p: PageDoc) =>
    !p.updatedAt ? <Chip>{t('pages.never')}</Chip> : p._status === 'draft' ? <Chip tone="amber">{t('pages.changes')}</Chip> : <Chip tone="green">{t('pages.live')}</Chip>

  return (
    <>
      <TopBar title={t('pages.title')} right={<SitePicker />} />
      <div className="page">
        <SearchBox value={q} onChange={setQ} placeholder={t('pages.search')} />

        {!query && (
          <section>
            <h2 className="section-title">{t('pages.siteWide')}</h2>
            <Link href={editHref('/', '&scope=global')} className="row row--card">
              <span className="row-icon row-icon--accent">
                <Icon name="globe" size={18} />
              </span>
              <span className="row-main">
                <b>{t('pages.global')}</b>
                <small>{t('pages.globalHint')}</small>
              </span>
              {global && status(global)}
            </Link>
          </section>
        )}

        <section>
          <h2 className="section-title">{t('pages.all')}</h2>
          {!pages ? (
            <Spinner />
          ) : shown.length === 0 ? (
            query ? <p className="muted center">{t('c.noResults', { q })}</p> : <Empty icon="pages" title={t('pages.empty')} />
          ) : (
            <div className="list list--card">
              {shown.map((p) => (
                <Link key={String(p.id)} href={editHref(p.path)} className="row">
                  <span className="row-icon">
                    <Icon name={p.path === '/' ? 'home' : 'pages'} size={18} />
                  </span>
                  <span className="row-main">
                    <b>{p.path === '/' ? pageName('/', t.lang) : docName(p, t.lang, '')}</b>
                    <small>
                      {p.path}
                      {p.updatedAt ? ` · ${t('pages.edited', { ago: ago(t, p.updatedAt) })}` : ''}
                    </small>
                  </span>
                  {status(p)}
                </Link>
              ))}
            </div>
          )}
        </section>

        <button className="btn btn--block" onClick={() => setOther(true)}>
          <Icon name="plus" size={17} /> {t('pages.other')}
        </button>
      </div>

      <Sheet
        open={other}
        onClose={() => setOther(false)}
        title={t('pages.other')}
        footer={
          <button className="btn btn--primary btn--block" onClick={openOther} disabled={!addr.trim()}>
            {t('c.open')}
          </button>
        }
      >
        <Field label={t('nav.website')} hint={t('pages.otherHint')}>
          <input
            value={addr}
            onChange={(e) => setAddr(e.target.value)}
            placeholder={t('pages.otherPlaceholder')}
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            onKeyDown={(e) => e.key === 'Enter' && openOther()}
          />
        </Field>
      </Sheet>
    </>
  )
}
