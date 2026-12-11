'use client'
import { sanitizeHtml } from '@cms/protocol'
import React, { useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/admin/icons'
import { useT } from '../../i18n/client'
import { InlinePrompt } from './Dropdown'

/** Bold / italic / underline / link editor for formatted text. Used by the page editor and the form view. */
export function RichEditor({ value, onChange, label }: { value: string; onChange: (html: string) => void; label?: string }) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (ref.current && document.activeElement !== ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value
  }, [value])
  const [linking, setLinking] = useState(false)
  const range = useRef<Range | null>(null)
  const saveRange = () => {
    const sel = window.getSelection()
    range.current = sel && sel.rangeCount && ref.current?.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null
  }
  const restoreRange = () => {
    ref.current?.focus()
    const sel = window.getSelection()
    if (range.current && sel) (sel.removeAllRanges(), sel.addRange(range.current))
  }
  const exec = (cmd: string, arg?: string) => {
    ref.current?.focus()
    document.execCommand(cmd, false, arg)
    if (ref.current) onChange(sanitizeHtml(ref.current.innerHTML))
  }
  return (
    <div className="ve-field">
      {label !== '' && <span>{label ?? t('ve.formatted')}</span>}
      <div className="ve-rt-bar" role="toolbar" aria-label={t('ve.formatted')}>
        {(
          [
            ['bold', 'bold', t('ve.bold')],
            ['italic', 'italic', t('ve.italic')],
            ['underline', 'underline', t('ve.underline')],
          ] as const
        ).map(([cmd, icon, title]) => (
          <button key={cmd} type="button" title={title} aria-label={title} onMouseDown={(e) => (e.preventDefault(), exec(cmd))}>
            <Icon name={icon} size={15} />
          </button>
        ))}
        <button type="button" title={t('ve.link')} aria-label={t('ve.link')} className={linking ? 'on' : ''} onMouseDown={(e) => (e.preventDefault(), saveRange(), setLinking(!linking))}>
          <Icon name="link" size={15} />
        </button>
        <button type="button" title={t('ve.clear')} aria-label={t('ve.clear')} onMouseDown={(e) => (e.preventDefault(), exec('removeFormat'), exec('unlink'))}>
          <Icon name="eraser" size={15} />
        </button>
      </div>
      {linking && (
        <InlinePrompt
          placeholder={t('ve.linkPlaceholder')}
          submitLabel={t('ve.addLink')}
          onCancel={() => setLinking(false)}
          onSubmit={(url) => {
            setLinking(false)
            restoreRange()
            exec('createLink', url)
          }}
        />
      )}
      <div ref={ref} className="ve-rt" contentEditable suppressContentEditableWarning onInput={(e) => onChange(sanitizeHtml((e.target as HTMLDivElement).innerHTML))} />
    </div>
  )
}
