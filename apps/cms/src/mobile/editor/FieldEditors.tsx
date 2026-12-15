'use client'
import { isGlobalKey, sanitizeHtml, type ContentPatch, type ContentValue, type DiscoveredEntry, type ImageValue, type LinkValue, type ListValue } from '@cms/protocol'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { buildTree, describeKey, humanizeSeg, itemTitle, type Names, type TreeNode } from '../../lib/contentTree'
import { imageFromMedia, type MediaDoc } from '../api'
import { useApp } from '../AppProvider'
import { PhotoPicker } from '../photos'
import { Icon, Sheet } from '../ui'
import type { PageEditor } from './usePageEditor'

/** Find the tree node of a key prefix, e.g. "home.champions.cards". */
export function findNode(tree: TreeNode, key: string): TreeNode | undefined {
  const segs = key.split('.')
  let node: TreeNode | undefined = tree
  for (let d = 1; d < segs.length && node; d++) node = node.children.get(d === 1 ? `${segs[0]}.${segs[1]}` : segs[d])
  return node
}

export const valueOf = (ed: PageEditor, key: string): ContentValue | undefined =>
  ed.content[key] ?? ed.entries.find((e) => e.key === key)?.value ?? (ed.selection?.key === key ? ed.selection.value : undefined)

/** Short, friendly name of one field: its label from the site, else a plain-language version of its key. */
export const fieldName = (e: DiscoveredEntry | undefined, key: string, lang: string) => e?.label ?? humanizeSeg(key.split('.').pop() ?? '', lang)

// ==================================================================== sheet for one field
export function FieldSheet({
  ed,
  names,
  pagePaths,
  resolveUrl,
  onShowOnPage,
}: {
  ed: PageEditor
  names?: Names
  pagePaths: string[]
  resolveUrl: (u?: string) => string
  onShowOnPage?: (key: string) => void
}) {
  const { t, isAdmin } = useApp()
  const sel = ed.selection
  // text typed straight on the page is edited there; this sheet opens for everything else
  const open = !!sel && !(sel.fromFrame && (sel.valueType === 'text' || sel.valueType === 'richText'))
  const key = sel?.key ?? ''
  const value = sel ? valueOf(ed, key) : undefined
  const entry = ed.entries.find((e) => e.key === key)
  const crumbs = useMemo(() => (sel ? describeKey(key, ed.entries, ed.content, names, t.lang) : []), [sel, key, ed.entries, ed.content, names, t.lang])
  const close = () => {
    ed.setSelection(null)
    ed.post({ source: 'cms-editor', type: 'deselect' })
  }
  const set = (v: ContentValue, coalesce = true) => ed.commit({ [key]: v }, { coalesce: coalesce ? key : undefined })
  const reset = () => {
    ed.commit({ [key]: null })
    ed.reloadFrame()
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title={sel ? sel.label ?? fieldName(entry, key, t.lang) : ''}
      footer={
        <button className="btn btn--primary btn--block" onClick={close}>
          {t('c.done')}
        </button>
      }
    >
      {sel && (
        <>
          <nav className="crumbs" aria-label={t('f.where')}>
            <span className="crumb-scope">{isGlobalKey(key) ? t('ed.siteWide') : t('h.thisPage')}</span>
            {crumbs.slice(0, -1).map((c, i) => (
              <React.Fragment key={i}>
                <Icon name="chevronRight" size={11} />
                <span>{c}</span>
              </React.Fragment>
            ))}
          </nav>
          {isAdmin && <code className="key">{key}</code>}
          {value ? (
            <ValueEditor ed={ed} k={key} value={value} onChange={set} pagePaths={pagePaths} resolveUrl={resolveUrl} names={names} />
          ) : (
            <p className="muted">{t('c.loading')}</p>
          )}
          <div className="sheet-links">
            {onShowOnPage && !sel.fromFrame && (
              <button className="link-btn" onClick={() => onShowOnPage(key)}>
                <Icon name="eye" size={15} /> {t('f.showOnPage')}
              </button>
            )}
            {ed.content[key] && value?.type !== 'list' && (
              <button className="link-btn link-btn--danger" onClick={reset}>
                <Icon name="undo" size={15} /> {t('f.reset')}
              </button>
            )}
          </div>
        </>
      )}
    </Sheet>
  )
}

// ==================================================================== editors per content type
export function ValueEditor({
  ed,
  k,
  value,
  onChange,
  pagePaths,
  resolveUrl,
  names,
}: {
  ed: PageEditor
  k: string
  value: ContentValue
  onChange: (v: ContentValue, coalesce?: boolean) => void
  pagePaths: string[]
  resolveUrl: (u?: string) => string
  names?: Names
}) {
  const original = ed.published[k] ?? ed.entries.find((e) => e.key === k)?.value
  switch (value.type) {
    case 'text':
      return <TextEditor value={value.value} original={original?.type === 'text' ? original.value : undefined} onChange={(v) => onChange({ type: 'text', value: v })} />
    case 'richText':
      return <RichEditor value={value.value} onChange={(html) => onChange({ type: 'richText', value: html })} />
    case 'link':
      return <LinkEditor value={value} onChange={onChange} pagePaths={pagePaths} resolveUrl={resolveUrl} />
    case 'image':
      return <ImageEditor value={value} onChange={onChange} resolveUrl={resolveUrl} />
    case 'list':
      return <ListEditor ed={ed} listKey={k} value={value} names={names} />
  }
}

function TextEditor({ value, original, onChange }: { value: string; original?: string; onChange: (v: string) => void }) {
  const { t } = useApp()
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight + 2, 360)}px`
  }, [value])
  const much = original && original.length > 12 && value.length > original.length * 1.6
  return (
    <label className="field">
      <span className="field-label">{t('f.text')}</span>
      <textarea ref={ref} rows={2} value={value} onChange={(e) => onChange(e.target.value)} />
      <small className={much ? 'field-warn' : 'field-hint'}>{much ? t('f.longer', { n: original!.length, m: value.length }) : t('f.chars', { n: value.length })}</small>
    </label>
  )
}

export function RichEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const { t } = useApp()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (ref.current && document.activeElement !== ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value
  }, [value])
  const exec = (cmd: string, arg?: string) => {
    ref.current?.focus()
    document.execCommand(cmd, false, arg)
    if (ref.current) onChange(sanitizeHtml(ref.current.innerHTML))
  }
  const addLink = () => {
    const url = window.prompt(t('f.linkPrompt'))
    if (url) exec('createLink', url.trim())
  }
  return (
    <div className="field">
      <span className="field-label">{t('f.formatted')}</span>
      <div className="rt-bar" role="toolbar" aria-label={t('f.formatted')}>
        {(
          [
            ['bold', 'bold', t('f.bold')],
            ['italic', 'italic', t('f.italic')],
            ['underline', 'underline', t('f.underline')],
          ] as const
        ).map(([cmd, icon, label]) => (
          <button key={cmd} type="button" aria-label={label} title={label} onMouseDown={(e) => (e.preventDefault(), exec(cmd))}>
            <Icon name={icon} size={17} />
          </button>
        ))}
        <button type="button" aria-label={t('f.link')} title={t('f.link')} onMouseDown={(e) => (e.preventDefault(), addLink())}>
          <Icon name="link" size={17} />
        </button>
        <button type="button" aria-label={t('f.clear')} title={t('f.clear')} onMouseDown={(e) => (e.preventDefault(), exec('removeFormat'), exec('unlink'))}>
          <Icon name="eraser" size={17} />
        </button>
      </div>
      <div ref={ref} className="rt" contentEditable suppressContentEditableWarning onInput={(e) => onChange(sanitizeHtml((e.target as HTMLDivElement).innerHTML))} />
    </div>
  )
}

const looksLikeUrl = (h: string) => !h || /^(https?:\/\/[^\s.]+\.[^\s]+|\/[^\s]*|#[^\s]*|mailto:[^\s@]+@[^\s]+|tel:[+\d\s()-]+)$/i.test(h.trim())

function LinkEditor({ value, onChange, pagePaths, resolveUrl }: { value: LinkValue; onChange: (v: ContentValue, c?: boolean) => void; pagePaths: string[]; resolveUrl: (u?: string) => string }) {
  const { t } = useApp()
  const bad = !looksLikeUrl(value.href)
  return (
    <>
      {value.label !== undefined && (
        <label className="field">
          <span className="field-label">{t('f.linkLabel')}</span>
          <input value={value.label} onChange={(e) => onChange({ ...value, label: e.target.value })} />
        </label>
      )}
      <label className={`field${bad ? ' field--error' : ''}`}>
        <span className="field-label">{t('f.linkTo')}</span>
        <input
          value={value.href}
          inputMode="url"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          onChange={(e) => onChange({ ...value, href: e.target.value })}
          placeholder="https://"
        />
        <small className={bad ? 'field-error' : 'field-hint'}>{bad ? t('f.linkBad') : t('f.linkToHint')}</small>
      </label>
      {pagePaths.length > 0 && (
        <div className="field">
          <span className="field-label">{t('f.linkPages')}</span>
          <div className="chips-row">
            {pagePaths.slice(0, 12).map((p) => (
              <button key={p} type="button" className={`chip-btn${value.href === p ? ' on' : ''}`} onClick={() => onChange({ ...value, href: p }, false)}>
                {p}
              </button>
            ))}
          </div>
        </div>
      )}
      <label className="switch-row">
        <span>{t('f.newTab')}</span>
        <input type="checkbox" role="switch" checked={!!value.newTab} onChange={(e) => onChange({ ...value, newTab: e.target.checked }, false)} />
      </label>
      {value.href && !bad && (
        <a className="link-btn" href={resolveUrl(value.href)} target="_blank" rel="noreferrer">
          <Icon name="external" size={15} /> {t('f.testLink')}
        </a>
      )}
    </>
  )
}

function ImageEditor({ value, onChange, resolveUrl }: { value: ImageValue; onChange: (v: ContentValue, c?: boolean) => void; resolveUrl: (u?: string) => string }) {
  const { t } = useApp()
  const [picking, setPicking] = useState<null | 'src' | 'mobileSrc'>(null)
  const pick = (m: MediaDoc) => {
    if (picking) onChange(imageFromMedia(m, value, picking), false)
    setPicking(null)
  }
  return (
    <div className="img-editor">
      <button className="img-preview" onClick={() => setPicking('src')} aria-label={t('f.replace')}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value.src ? <img src={resolveUrl(value.src)} alt="" /> : <span>{t('f.noImage')}</span>}
        <span className="img-preview-cta">
          <Icon name="camera" size={16} /> {t('f.replace')}
        </span>
      </button>
      <label className="field">
        <span className="field-label">{t('f.alt')}</span>
        <input value={value.alt ?? ''} onChange={(e) => onChange({ ...value, alt: e.target.value })} placeholder={t('f.altPlaceholder')} />
        <small className={value.alt ? 'field-hint' : 'field-warn'}>{value.alt ? t('f.altHint') : t('f.altMissing')}</small>
      </label>
      <div className="field">
        <span className="field-label">{t('f.mobile')}</span>
        {value.mobileSrc ? (
          <div className="mobile-img">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={resolveUrl(value.mobileSrc)} alt="" />
            <button className="btn btn--small" onClick={() => setPicking('mobileSrc')}>
              {t('c.change')}
            </button>
            <button className="link-btn link-btn--danger" onClick={() => onChange({ ...value, mobileSrc: undefined, mobileMediaId: undefined }, false)}>
              {t('c.remove')}
            </button>
          </div>
        ) : (
          <button className="btn btn--small" onClick={() => setPicking('mobileSrc')}>
            <Icon name="mobile" size={16} /> {t('f.setMobile')}
          </button>
        )}
        <small className="field-hint">{t('f.mobileHint')}</small>
      </div>
      <PhotoPicker open={!!picking} onClose={() => setPicking(null)} onPick={pick} />
    </div>
  )
}

// ==================================================================== lists: reorder, copy, remove
export function listOps(ed: PageEditor, listKey: string, value: ListValue) {
  const items = value.items
  const write = (next: ListValue['items'], extra: ContentPatch = {}) => ed.commit({ ...extra, [listKey]: { type: 'list', items: next } })
  return {
    move(id: string, dir: -1 | 1) {
      const i = items.findIndex((x) => x.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= items.length) return
      const next = [...items]
      ;[next[i], next[j]] = [next[j], next[i]]
      write(next)
    },
    duplicate(id: string) {
      const i = items.findIndex((x) => x.id === id)
      if (i < 0) return
      const src = items[i]
      const newId = `i${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
      const next = [...items]
      next.splice(i + 1, 0, { id: newId, base: src.base ?? src.id })
      // the copy starts with the original's current words and photos
      const from = `${listKey}.${id}.`
      const to = `${listKey}.${newId}.`
      const patch: ContentPatch = {}
      for (const e of ed.entries) if (e.key.startsWith(from)) patch[to + e.key.slice(from.length)] = e.value
      for (const [k, v] of Object.entries(ed.content)) if (k.startsWith(from)) patch[to + k.slice(from.length)] = v
      write(next, patch)
      return newId
    },
    remove(id: string) {
      const prefix = `${listKey}.${id}.`
      const patch: ContentPatch = {}
      for (const k of Object.keys(ed.content)) if (k.startsWith(prefix)) patch[k] = null
      write(
        items.filter((x) => x.id !== id),
        patch,
      )
    },
  }
}

function ListEditor({ ed, listKey, value, names }: { ed: PageEditor; listKey: string; value: ListValue; names?: Names }) {
  const { t, confirm, toast } = useApp()
  const tree = useMemo(() => buildTree(ed.entries), [ed.entries])
  const node = findNode(tree, listKey)
  const ops = listOps(ed, listKey, value)
  const titleOf = (id: string) => {
    const n = node?.children.get(id)
    return n ? itemTitle(n, ed.content, t.lang) : humanizeSeg(id, t.lang)
  }
  const remove = async (id: string) => {
    const name = titleOf(id)
    const ok = await confirm({ title: value.items.length <= 1 ? t('f.removeLast') : t('f.removeItem', { name }), danger: true, ok: t('c.remove') })
    if (!ok) return
    ops.remove(id)
    toast(t('f.removed'), 'ok', { label: t('ed.undo'), run: ed.undo })
  }
  void names
  return (
    <div className="list-editor">
      <p className="muted small">{t('f.listHint')}</p>
      <ol className="items">
        {value.items.map((it, i) => (
          <li key={it.id} className="item-row">
            <span className="item-num">{i + 1}</span>
            <span className="item-title">{titleOf(it.id)}</span>
            <span className="item-actions">
              <button className="icon-btn" disabled={i === 0} onClick={() => ops.move(it.id, -1)} aria-label={t('f.moveUp')} title={t('f.moveUp')}>
                <Icon name="arrowUp" size={17} />
              </button>
              <button className="icon-btn" disabled={i === value.items.length - 1} onClick={() => ops.move(it.id, 1)} aria-label={t('f.moveDown')} title={t('f.moveDown')}>
                <Icon name="arrowDown" size={17} />
              </button>
              <button className="icon-btn" onClick={() => ops.duplicate(it.id)} aria-label={t('f.duplicate')} title={t('f.duplicate')}>
                <Icon name="duplicate" size={17} />
              </button>
              <button className="icon-btn icon-btn--danger" onClick={() => remove(it.id)} aria-label={t('c.remove')} title={t('c.remove')}>
                <Icon name="trash" size={17} />
              </button>
            </span>
          </li>
        ))}
      </ol>
      {value.items.length > 0 && (
        <button className="btn btn--block" onClick={() => ops.duplicate(value.items[value.items.length - 1].id)}>
          <Icon name="plus" size={17} /> {t('f.add')}
        </button>
      )}
    </div>
  )
}
