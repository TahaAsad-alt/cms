'use client'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import React, { useState } from 'react'
import { Icon, type IconName } from './icons'

type Child = { href: string; label: string; count?: number; exact?: boolean; matchQuery?: boolean }
export type NavEntry =
  | { type: 'link'; href: string; label: string; icon: IconName; count?: number; badge?: string; exact?: boolean; external?: boolean }
  | { type: 'group'; label: string; icon: IconName; children: Child[] }
  | { type: 'divider' }

function useIsActive() {
  const pathname = usePathname() ?? ''
  const search = useSearchParams()?.toString() ?? ''
  return (href: string, exact?: boolean, matchQuery?: boolean) => {
    const [p, q = ''] = href.split('?')
    if (matchQuery) return pathname === p && decodeURIComponent(search) === decodeURIComponent(q)
    if (exact) return pathname === p && (!search || !/where/.test(search))
    return pathname === p || pathname.startsWith(p + '/')
  }
}

export function NavLinks({ entries }: { entries: NavEntry[] }) {
  const isActive = useIsActive()
  return (
    <div className="cms-nav__links">
      {entries.map((e, i) => {
        if (e.type === 'divider') return <hr key={i} className="cms-nav__divider" />
        if (e.type === 'group') return <Group key={i} entry={e} isActive={isActive} />
        const active = !e.external && isActive(e.href, e.exact)
        const inner = (
          <>
            <Icon name={e.icon} />
            <span className="cms-nav__label">{e.label}</span>
            {e.badge && (
              <span className="cms-nav__badge cms-nav__badge--online">
                <i />
                {e.badge}
              </span>
            )}
            {e.count !== undefined && <span className="cms-nav__count">{e.count}</span>}
          </>
        )
        return e.external ? (
          <a key={i} href={e.href} target="_blank" rel="noreferrer" className="cms-nav__item">
            {inner}
          </a>
        ) : (
          <Link key={i} href={e.href} className={`cms-nav__item${active ? ' is-active' : ''}`}>
            {inner}
          </Link>
        )
      })}
    </div>
  )
}

function Group({ entry, isActive }: { entry: Extract<NavEntry, { type: 'group' }>; isActive: ReturnType<typeof useIsActive> }) {
  const [open, setOpen] = useState(true)
  return (
    <div className={`cms-nav__group${open ? ' is-open' : ''}`}>
      <button type="button" className="cms-nav__item" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Icon name={entry.icon} />
        <span className="cms-nav__label">{entry.label}</span>
        <span className="cms-nav__chev">
          <Icon name="chevron" size={16} />
        </span>
      </button>
      {open && (
        <div className="cms-nav__children">
          {entry.children.map((c) => (
            <Link key={c.href} href={c.href} className={`cms-nav__sub${isActive(c.href, c.exact, c.matchQuery) ? ' is-active' : ''}`}>
              <span className="cms-nav__label">{c.label}</span>
              {c.count !== undefined && <span className="cms-nav__count">{c.count}</span>}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
