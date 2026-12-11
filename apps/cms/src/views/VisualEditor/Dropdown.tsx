'use client'
import React, { useEffect, useId, useRef, useState } from 'react'
import { useT } from '../../i18n/client'
import { Icon, type IconName } from '../../components/admin/icons'

export type DropdownOption = { value: string; label: string; hint?: string; badge?: string }

/**
 * Styled replacement for <select>: a button + listbox popover with optional search,
 * keyboard navigation (arrows / enter / escape) and an optional footer action.
 */
export function Dropdown({
  value,
  options,
  onChange,
  icon,
  label,
  searchable,
  footer,
  width = 220,
}: {
  value: string
  options: DropdownOption[]
  onChange: (value: string) => void
  icon?: IconName
  label: string
  searchable?: boolean
  /** Extra content at the bottom of the menu; receives a close() callback. */
  footer?: (close: () => void) => React.ReactNode
  width?: number
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [hi, setHi] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const listId = useId()
  const current = options.find((o) => o.value === value)
  const shown = options.filter((o) => !q || (o.label + (o.hint ?? '')).toLowerCase().includes(q.toLowerCase()))

  useEffect(() => {
    if (!open) return
    // composedPath: the clicked node may already be detached by a re-render (e.g. footer swap)
    const onDoc = (e: MouseEvent) => root.current && !e.composedPath().includes(root.current) && setOpen(false)
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  useEffect(() => {
    if (open) {
      setQ('')
      setHi(Math.max(0, options.findIndex((o) => o.value === value)))
    }
  }, [open, options, value])

  const choose = (v: string) => {
    onChange(v)
    setOpen(false)
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      setOpen(true)
      return
    }
    if (!open) return
    if (e.key === 'Escape') setOpen(false)
    else if (e.key === 'ArrowDown') (e.preventDefault(), setHi((h) => Math.min(shown.length - 1, h + 1)))
    else if (e.key === 'ArrowUp') (e.preventDefault(), setHi((h) => Math.max(0, h - 1)))
    else if (e.key === 'Enter' && shown[hi]) (e.preventDefault(), choose(shown[hi].value))
  }

  return (
    <div className="ve-dd" ref={root} onKeyDown={onKey}>
      <button
        type="button"
        className={`ve-dd__trigger${open ? ' is-open' : ''}`}
        style={{ maxWidth: width }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={label}
        onClick={() => setOpen(!open)}
      >
        {icon && <Icon name={icon} size={16} />}
        <span className="ve-dd__value">{current?.label ?? value}</span>
        {current?.badge && <span className="ve-dd__badge">{current.badge}</span>}
        <span className="ve-dd__chev">
          <Icon name="chevron" size={16} />
        </span>
      </button>
      {open && (
        <div className="ve-dd__menu" style={{ minWidth: Math.max(width, 240) }}>
          {searchable && (
            <div className="ve-dd__search">
              <Icon name="search" size={15} />
              <input autoFocus placeholder={t('common.search')} value={q} onChange={(e) => (setQ(e.target.value), setHi(0))} />
            </div>
          )}
          <ul role="listbox" id={listId} aria-label={label}>
            {shown.length === 0 && <li className="ve-dd__empty">{t('common.noMatches')}</li>}
            {shown.map((o, i) => (
              <li
                key={o.value}
                role="option"
                aria-selected={o.value === value}
                className={`ve-dd__opt${i === hi ? ' is-hi' : ''}${o.value === value ? ' is-sel' : ''}`}
                onMouseEnter={() => setHi(i)}
                onMouseDown={(e) => (e.preventDefault(), choose(o.value))}
              >
                <span className="ve-dd__opt-text">
                  <span>{o.label}</span>
                  {o.hint && <small>{o.hint}</small>}
                </span>
                {o.badge && <span className="ve-dd__badge">{o.badge}</span>}
                {o.value === value && (
                  <span className="ve-dd__tick">
                    <Icon name="check" size={15} />
                  </span>
                )}
              </li>
            ))}
          </ul>
          {footer && <div className="ve-dd__footer">{footer(() => setOpen(false))}</div>}
        </div>
      )}
    </div>
  )
}

/** Small inline "enter a value" form used instead of window.prompt(). */
export function InlinePrompt({
  placeholder,
  submitLabel,
  initial = '',
  onSubmit,
  onCancel,
}: {
  placeholder: string
  submitLabel: string
  initial?: string
  onSubmit: (v: string) => void
  onCancel: () => void
}) {
  const t = useT()
  const [v, setV] = useState(initial)
  return (
    <form
      className="ve-prompt"
      onSubmit={(e) => {
        e.preventDefault()
        if (v.trim()) onSubmit(v.trim())
      }}
    >
      <input autoFocus value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), onCancel())} />
      <button type="submit" className="ve-btn ve-btn--primary">
        {submitLabel}
      </button>
      <button type="button" className="ve-icon" onClick={onCancel} title={t('common.cancel')} aria-label={t('common.cancel')}>
        <Icon name="close" size={16} />
      </button>
    </form>
  )
}
