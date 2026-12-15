'use client'
import { splitContent, type ContentMap, type ContentValue } from '@cms/protocol'
import React, { useEffect, useMemo, useState } from 'react'
import { describeKey, previewValue, type Names } from '../../lib/contentTree'
import { listVersions, type VersionDoc } from '../api'
import { useApp } from '../AppProvider'
import { ago } from '../strings'
import { Chip, Empty, Icon, Segmented, Sheet, Spinner } from '../ui'
import { stable, type PageEditor } from './usePageEditor'

type Scope = 'page' | 'global'

const diffKeys = (a: ContentMap, b: ContentMap) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => JSON.stringify(a[k] ?? null) !== JSON.stringify(b[k] ?? null))

/** Every save and publish of this page (and of the header & footer), with what changed and a way back. */
export function History({ ed, names, initialScope = 'page' }: { ed: PageEditor; names?: Names; initialScope?: Scope }) {
  const { t, confirm, toast } = useApp()
  const [scope, setScope] = useState<Scope>(initialScope)
  const [versions, setVersions] = useState<VersionDoc[] | null>(null)
  const [open, setOpen] = useState<VersionDoc | null>(null)
  const doc = scope === 'page' ? ed.docs.page : ed.docs.global

  useEffect(() => {
    let live = true
    setVersions(null)
    if (!doc) return setVersions([])
    listVersions(doc.id)
      .then((v) => live && setVersions(v))
      .catch(() => live && setVersions([]))
    return () => {
      live = false
    }
  }, [doc?.id, doc?.updatedAt]) // eslint-disable-line react-hooks/exhaustive-deps

  const current = useMemo(() => splitContent(ed.content)[scope], [ed.content, scope])
  const nameOf = (k: string) => describeKey(k, ed.entries, ed.content, names, t.lang).join(' › ')

  const restore = async (v: VersionDoc) => {
    const ok = await confirm({ title: t('h.restore'), body: t('h.restoreHint'), ok: t('h.restore') })
    if (!ok) return
    const other = splitContent(ed.content)[scope === 'page' ? 'global' : 'page']
    ed.replaceAll({ ...other, ...((v.version.content ?? {}) as ContentMap) })
    ed.reloadFrame()
    setOpen(null)
    toast(t('h.restored'), 'ok', { label: t('ed.undo'), run: ed.undo })
  }

  const changes = open ? diffKeys((open.version.content ?? {}) as ContentMap, current) : []

  return (
    <div className="pad history">
      <Segmented
        label={t('ed.history')}
        value={scope}
        onChange={setScope}
        options={[
          { value: 'page', label: t('h.thisPage') },
          { value: 'global', label: t('h.global') },
        ]}
      />
      {!versions ? (
        <Spinner />
      ) : versions.length === 0 ? (
        <Empty icon="history" title={t('h.empty')} />
      ) : (
        <ol className="timeline">
          {versions.map((v) => {
            const vc = (v.version.content ?? {}) as ContentMap
            const same = stable(vc) === stable(current)
            const n = same ? 0 : diffKeys(vc, current).length
            const pub = v.version._status === 'published'
            return (
              <li key={String(v.id)}>
                <button className="timeline-row" onClick={() => setOpen(v)}>
                  <span className={`timeline-dot${pub ? ' is-pub' : ''}`} />
                  <span className="row-main">
                    <b>
                      {new Date(v.updatedAt).toLocaleString(t.lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      <span className="muted"> · {ago(t, v.updatedAt)}</span>
                    </b>
                    <small>
                      {pub ? <Chip tone="green">{t('h.published')}</Chip> : <Chip>{v.autosave ? t('h.autosave') : t('h.draft')}</Chip>}{' '}
                      {same ? t('h.same') : t('h.changes', { n })}
                    </small>
                  </span>
                  <Icon name="chevronRight" size={16} />
                </button>
              </li>
            )
          })}
        </ol>
      )}

      <Sheet
        open={!!open}
        onClose={() => setOpen(null)}
        title={open ? new Date(open.updatedAt).toLocaleString(t.lang, { dateStyle: 'medium', timeStyle: 'short' }) : ''}
        tall
        footer={
          open && changes.length > 0 ? (
            <button className="btn btn--primary btn--block" onClick={() => restore(open)}>
              <Icon name="history" size={17} /> {t('h.restore')}
            </button>
          ) : undefined
        }
      >
        {open && (
          <>
            <h3 className="sub">{t('h.what')}</h3>
            {changes.length === 0 ? (
              <p className="muted">{t('h.same')}</p>
            ) : (
              <ul className="diff">
                {changes.slice(0, 60).map((k) => (
                  <li key={k}>
                    <b>{nameOf(k)}</b>
                    <DiffValue label={t('h.before')} v={(open.version.content as ContentMap | undefined)?.[k]} />
                    <DiffValue label={t('h.now')} v={current[k]} />
                  </li>
                ))}
              </ul>
            )}
            {changes.length > 0 && <p className="muted small">{t('h.restoreHint')}</p>}
          </>
        )}
      </Sheet>
    </div>
  )
}

function DiffValue({ label, v }: { label: string; v?: ContentValue }) {
  const { t } = useApp()
  return (
    <div className="diff-val">
      <span>{label}</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {v?.type === 'image' && v.src ? <img src={v.src} alt="" /> : <q>{v ? (v.type === 'list' ? t('ed.items', { n: v.items.length }) : previewValue(v) || '—') : t('h.removedField')}</q>}
    </div>
  )
}
