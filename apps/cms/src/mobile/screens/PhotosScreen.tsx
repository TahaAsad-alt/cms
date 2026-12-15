'use client'
import Link from 'next/link'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { absUrl, deleteMedia, listMedia, listPages, mediaUsage, updateMedia, usageOf, type MediaDoc, type PageDoc } from '../api'
import { useApp } from '../AppProvider'
import { formatBytes } from '../image'
import { useFilePickers, useUploader, thumbOf } from '../photos'
import { Empty, Field, Icon, SearchBox, Segmented, Sheet, Shell, SitePicker, Spinner, TopBar } from '../ui'
import { docHref, docName } from './HomeScreen'

type Filter = 'all' | 'used' | 'unused'

export function PhotosScreen() {
  return (
    <Shell>
      <Photos />
    </Shell>
  )
}

function Photos() {
  const { site, t, toast, confirm } = useApp()
  const [docs, setDocs] = useState<MediaDoc[] | null>(null)
  const [pages, setPages] = useState<PageDoc[]>([])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState<MediaDoc | null>(null)
  const [alt, setAlt] = useState('')
  const [dragging, setDragging] = useState(false)
  const { upload, progress } = useUploader(site?.id)

  const load = useCallback(async () => {
    if (!site) return
    const [m, p] = await Promise.all([listMedia(site.id).catch(() => [] as MediaDoc[]), listPages(site.id).catch(() => [] as PageDoc[])])
    setDocs(m)
    setPages(p)
  }, [site])

  useEffect(() => {
    setDocs(null)
    load()
  }, [load])

  const onFiles = async (f: FileList | File[] | null) => {
    const up = await upload(f)
    if (up.length) setDocs((d) => [...up, ...(d ?? [])])
  }
  const { inputs, pickFiles, takePhoto } = useFilePickers(onFiles)
  const usage = useMemo(() => mediaUsage(pages), [pages])

  if (!site) return null
  const query = q.trim().toLowerCase()
  const shown = (docs ?? []).filter((d) => {
    if (query && !`${d.filename ?? ''} ${d.alt ?? ''}`.toLowerCase().includes(query)) return false
    if (filter === 'all') return true
    const used = usageOf(usage, d).length > 0
    return filter === 'used' ? used : !used
  })

  const show = (d: MediaDoc) => {
    setOpen(d)
    setAlt(d.alt ?? '')
  }

  const saveAlt = async () => {
    if (!open || alt === (open.alt ?? '')) return
    try {
      const doc = await updateMedia(open.id, { alt })
      setDocs((list) => list?.map((x) => (x.id === doc.id ? { ...x, alt: doc.alt } : x)) ?? null)
      setOpen((o) => (o ? { ...o, alt: doc.alt } : o))
      toast(t('c.saved'))
    } catch (e) {
      toast(t('c.error', { msg: (e as Error).message }), 'error')
    }
  }

  const remove = async () => {
    if (!open) return
    const used = usageOf(usage, open)
    const ok = await confirm({
      title: t('p.delete'),
      body: used.length ? t('p.deleteUsed', { pages: used.map((p) => docName(p, t.lang, t('pages.global'))).join(', ') }) : t('p.deleteConfirm'),
      ok: t('p.delete'),
      danger: true,
    })
    if (!ok) return
    try {
      await deleteMedia(open.id)
      setDocs((list) => list?.filter((x) => x.id !== open.id) ?? null)
      setOpen(null)
      toast(t('p.deleted'))
    } catch (e) {
      toast(t('c.error', { msg: (e as Error).message }), 'error')
    }
  }

  const copy = async () => {
    if (!open) return
    await navigator.clipboard?.writeText(absUrl(open.url)).catch(() => {})
    toast(t('p.copied'))
  }

  const usedOn = open ? usageOf(usage, open) : []

  return (
    <>
      <TopBar title={t('p.title')} right={<SitePicker />} />
      <div
        className={`page${dragging ? ' is-dragging' : ''}`}
        onDragOver={(e) => (e.preventDefault(), setDragging(true))}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          onFiles(e.dataTransfer.files)
        }}
      >
        {inputs}
        <div className="upload-row">
          <button className="btn btn--primary" onClick={takePhoto} disabled={!!progress}>
            <Icon name="camera" size={18} /> {t('p.camera')}
          </button>
          <button className="btn" onClick={pickFiles} disabled={!!progress}>
            <Icon name="upload" size={18} /> {t('p.upload')}
          </button>
        </div>
        {progress && (
          <p className="progress-line" role="status">
            <span className="spinner spinner--sm" /> {progress}
          </p>
        )}
        <SearchBox value={q} onChange={setQ} placeholder={t('p.search')} />
        <Segmented
          label={t('p.title')}
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: t('p.all') },
            { value: 'used', label: t('p.used') },
            { value: 'unused', label: t('p.unused') },
          ]}
        />
        {!docs ? (
          <Spinner />
        ) : shown.length === 0 ? (
          query ? <p className="muted center">{t('c.noResults', { q })}</p> : <Empty icon="image" title={t('p.empty')} />
        ) : (
          <div className="photo-grid">
            {shown.map((d) => (
              <button key={String(d.id)} className="photo-tile" onClick={() => show(d)} aria-label={d.alt || d.filename}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumbOf(d)} alt={d.alt ?? ''} loading="lazy" />
                {usageOf(usage, d).length > 0 && <span className="photo-used" title={t('p.used')} />}
              </button>
            ))}
          </div>
        )}
        <p className="muted small center">{t('p.optimiseNote')}</p>
      </div>

      <Sheet
        open={!!open}
        onClose={() => (saveAlt(), setOpen(null))}
        title={t('p.details')}
        tall
        footer={
          <button className="btn btn--danger btn--block" onClick={remove}>
            <Icon name="trash" size={17} /> {t('p.delete')}
          </button>
        }
      >
        {open && (
          <>
            <div className="photo-big">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={open.sizes?.md?.url || open.url} alt={open.alt ?? ''} />
            </div>
            <Field label={t('f.alt')} hint={alt ? t('f.altHint') : undefined} error={null}>
              <input value={alt} onChange={(e) => setAlt(e.target.value)} onBlur={saveAlt} placeholder={t('f.altPlaceholder')} />
            </Field>
            {!alt && <p className="field-warn small">{t('f.altMissing')}</p>}
            <dl className="meta">
              <dt>{t('p.size')}</dt>
              <dd>
                {open.width && open.height ? `${open.width} × ${open.height} · ` : ''}
                {formatBytes(open.filesize)}
              </dd>
              <dt>{t('p.usedOn')}</dt>
              <dd>
                {usedOn.length === 0
                  ? t('p.notUsed')
                  : usedOn.map((p, i) => (
                      <React.Fragment key={String(p.id)}>
                        {i > 0 && ', '}
                        <Link href={docHref(p)}>{docName(p, t.lang, t('pages.global'))}</Link>
                      </React.Fragment>
                    ))}
              </dd>
            </dl>
            <button className="link-btn" onClick={copy}>
              <Icon name="copy" size={15} /> {t('p.copyLink')}
            </button>
          </>
        )}
      </Sheet>
    </>
  )
}
