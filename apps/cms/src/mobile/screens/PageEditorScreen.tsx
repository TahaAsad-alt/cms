'use client'
import type { OverlayStrings } from '@cms/protocol'
import { useRouter, useSearchParams } from 'next/navigation'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { fieldWords } from '../../lib/contentTree'
import { pageName } from '../../lib/pageName'
import { listPages, GLOBAL_PATH } from '../api'
import { useApp } from '../AppProvider'
import { ContentBrowser } from '../editor/ContentBrowser'
import { FieldSheet } from '../editor/FieldEditors'
import { History } from '../editor/History'
import { Preview } from '../editor/Preview'
import { usePageEditor, type EditorStatus } from '../editor/usePageEditor'
import { Icon, Segmented, Shell, Sheet, TopBar } from '../ui'

type Tab = 'content' | 'preview' | 'history'

export function PageEditorScreen() {
  return (
    <Shell bare>
      <Editor />
    </Shell>
  )
}

function Editor() {
  const { site, t, toast, confirm, isAdmin, online } = useApp()
  const router = useRouter()
  const sp = useSearchParams()
  const path = sp.get('path') || '/'
  const scope = sp.get('scope') === 'global' ? 'global' : 'all'
  const [tab, setTabState] = useState<Tab>((sp.get('tab') as Tab) || (scope === 'global' ? 'content' : 'preview'))
  const [menu, setMenu] = useState(false)
  const [pagePaths, setPagePaths] = useState<string[]>([])

  const setTab = (next: Tab) => {
    setTabState(next)
    const u = new URL(window.location.href)
    u.searchParams.set('tab', next)
    window.history.replaceState(null, '', u)
  }

  const overlayUi = useMemo<OverlayStrings>(
    () => ({
      item: t.lang === 'es' ? 'Elemento' : t.lang === 'nl' ? 'Onderdeel' : 'Item',
      moveUp: t('f.moveUp'),
      moveDown: t('f.moveDown'),
      duplicate: t('f.duplicate'),
      remove: t('c.remove'),
      types: { text: t('f.text'), richText: t('f.text'), image: t('f.image'), link: t('f.link'), list: t('f.list') },
      fields: fieldWords(t.lang),
    }),
    [t],
  )

  const onNavigate = useCallback(
    (p: string) => {
      if (p !== path) router.replace(`/app/pages/edit?path=${encodeURIComponent(p)}&tab=preview`)
    },
    [path, router],
  )
  const onSaveError = useCallback((msg: string) => toast(t('ed.saveFailed', { msg }), 'error'), [t, toast])
  const ed = usePageEditor({ site, path, onNavigate, onSaveError, overlayUi })

  useEffect(() => {
    if (site) listPages(site.id).then((ps) => setPagePaths(ps.map((p) => p.path).filter((p) => p !== GLOBAL_PATH).sort())).catch(() => {})
  }, [site])

  const names = useMemo(() => Object.fromEntries((site?.sectionNames ?? []).map((r) => [r.key, r.name])), [site])
  const resolveUrl = useCallback(
    (u?: string) => {
      if (!u) return ''
      try {
        return new URL(u, site?.previewUrl ?? window.location.origin).href
      } catch {
        return u
      }
    },
    [site],
  )

  if (!site) return null

  const doPublish = async () => {
    try {
      await ed.publish()
      toast(t('ed.published'))
    } catch (e) {
      toast(t('ed.publishFailed', { msg: (e as Error).message }), 'error')
    }
  }

  const discard = async () => {
    setMenu(false)
    if (await confirm({ title: t('ed.discard'), body: t('ed.discardConfirm'), ok: t('ed.discard'), danger: true })) {
      ed.discard()
      toast(t('ed.discarded'), 'ok', { label: t('ed.undo'), run: ed.undo })
    }
  }

  const status: EditorStatus = !online && ed.status !== 'saved' ? 'offline' : ed.status
  const statusText: Record<EditorStatus, string> = {
    loading: t('ed.status.loading'),
    saving: t('ed.status.saving'),
    dirty: t('ed.status.dirty'),
    saved: ed.unpublished ? t('ed.status.draft') : t('ed.status.live'),
    error: t('ed.status.error'),
    offline: t('ed.status.offline'),
  }
  const title = scope === 'global' ? t('pages.global') : pageName(path, t.lang)
  const liveUrl = `${site.previewUrl.replace(/\/$/, '')}${path}`

  return (
    <div className="editor">
      <TopBar
        back="/app/pages"
        title={title}
        sub={
          <span className={`status status--${status}${ed.unpublished && status === 'saved' ? ' status--draft' : ''}`}>
            <span className="status-dot" /> {statusText[status]}
          </span>
        }
        right={
          <>
            <button className="icon-btn" onClick={ed.undo} disabled={!ed.canUndo} aria-label={t('ed.undo')} title={t('ed.undo')}>
              <Icon name="undo" size={20} />
            </button>
            <button className="icon-btn" onClick={ed.redo} disabled={!ed.canRedo} aria-label={t('ed.redo')} title={t('ed.redo')}>
              <Icon name="redo" size={20} />
            </button>
            <button className="icon-btn" onClick={() => setMenu(true)} aria-label={t('ed.more')} title={t('ed.more')}>
              <Icon name="more" size={20} />
            </button>
          </>
        }
      />

      <div className="editor-tabs">
        <Segmented
          label={title}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'preview', label: t('ed.preview'), icon: 'eye' },
            { value: 'content', label: t('ed.content'), icon: 'list' },
            { value: 'history', label: t('ed.history'), icon: 'history' },
          ]}
        />
      </div>

      {ed.localBackup && (
        <div className="banner banner--info">
          <span>{t('ed.restoreLocal')}</span>
          <button className="btn btn--small btn--primary" onClick={ed.keepBackup}>
            {t('ed.restoreLocalYes')}
          </button>
          <button className="btn btn--small" onClick={ed.dropBackup}>
            {t('ed.restoreLocalNo')}
          </button>
        </div>
      )}
      {ed.conflict && (
        <div className="banner banner--warn">
          <span>{t('ed.conflict')}</span>
          <button className="btn btn--small" onClick={ed.reload}>
            {t('ed.conflictReload')}
          </button>
        </div>
      )}
      {ed.loadError && (
        <div className="banner banner--warn">
          <span>{t('c.error', { msg: ed.loadError })}</span>
          <button className="btn btn--small" onClick={ed.reload}>
            {t('c.retry')}
          </button>
        </div>
      )}

      <main className="editor-body">
        {/* the preview stays loaded behind the other tabs: it tells us what can be edited */}
        <Preview ed={ed} site={site} path={path} visible={tab === 'preview'} />
        {tab === 'content' && (
          <ContentBrowser
            ed={ed}
            names={names}
            scope={scope}
            resolveUrl={resolveUrl}
            pageLabel={scope === 'global' ? title : `${title} · ${path}`}
            onShow={
              scope === 'global'
                ? undefined
                : (key) => {
                    setTab('preview')
                    setTimeout(() => ed.post({ source: 'cms-editor', type: 'focus', key }), 150)
                  }
            }
          />
        )}
        {tab === 'history' && <History ed={ed} names={names} initialScope={scope === 'global' ? 'global' : 'page'} />}
      </main>

      <footer className="publish-bar">
        <span className={`publish-note${ed.unpublished ? ' is-pending' : ''}`}>{ed.unpublished ? t('pages.changes') : t('pages.live')}</span>
        <button className="btn btn--primary btn--publish" onClick={doPublish} disabled={ed.publishing || ed.status === 'loading' || !ed.unpublished || !online}>
          {ed.publishing ? t('ed.publishing') : t('ed.publish')}
          {!ed.publishing && <Icon name="send" size={16} />}
        </button>
      </footer>

      <FieldSheet
        ed={ed}
        names={names}
        pagePaths={pagePaths}
        resolveUrl={resolveUrl}
        onShowOnPage={(key) => {
          ed.setSelection(null)
          setTab('preview')
          setTimeout(() => ed.post({ source: 'cms-editor', type: 'focus', key }), 150)
        }}
      />

      <Sheet open={menu} onClose={() => setMenu(false)} title={title}>
        <div className="list">
          <a className="row" href={liveUrl} target="_blank" rel="noreferrer" onClick={() => setMenu(false)}>
            <span className="row-icon">
              <Icon name="external" size={18} />
            </span>
            <span className="row-main">
              <b>{t('ed.viewLive')}</b>
              <small>{liveUrl.replace(/^https?:\/\//, '')}</small>
            </span>
          </a>
          <button className="row" onClick={discard} disabled={!ed.unpublished}>
            <span className="row-icon">
              <Icon name="undo" size={18} />
            </span>
            <span className="row-main">
              <b>{t('ed.discard')}</b>
            </span>
          </button>
          <button className="row" onClick={() => (setMenu(false), setTab('history'))}>
            <span className="row-icon">
              <Icon name="history" size={18} />
            </span>
            <span className="row-main">
              <b>{t('ed.history')}</b>
            </span>
          </button>
          <a className="row" href={`/admin/visual-editor?site=${site.id}&path=${encodeURIComponent(path)}`}>
            <span className="row-icon">
              <Icon name="desktop" size={18} />
            </span>
            <span className="row-main">
              <b>{t('ed.fullEditor')}</b>
              {isAdmin && <small>/admin/visual-editor</small>}
            </span>
          </a>
        </div>
      </Sheet>
    </div>
  )
}
