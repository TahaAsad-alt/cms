'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import React, { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon, type IconName } from '../components/admin/icons'
import { useApp } from './AppProvider'

export { Icon, type IconName }

// ---------------------------------------------------------------- bottom sheet (centered dialog on wide screens)
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  tall,
}: {
  open: boolean
  onClose: () => void
  title?: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  tall?: boolean
}) {
  const { t } = useApp()
  const id = useId()
  const boxRef = useRef<HTMLDivElement>(null)
  const startY = useRef<number | null>(null)
  const [drag, setDrag] = useState(0)

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.classList.add('no-scroll')
    setTimeout(() => boxRef.current?.querySelector<HTMLElement>('input,textarea,[contenteditable],button:not(.sheet-close)')?.focus({ preventScroll: true }), 120)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('no-scroll')
      prev?.focus?.({ preventScroll: true })
    }
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null
  // portal: a parent with backdrop-filter (the top bar) would otherwise trap the fixed sheet inside it
  return createPortal(
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={boxRef}
        className={`sheet${tall ? ' sheet--tall' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? id : undefined}
        style={drag ? { transform: `translateY(${drag}px)`, transition: 'none' } : undefined}
      >
        {/* drag the handle down to close, like a native sheet */}
        <div
          className="sheet-grab"
          onTouchStart={(e) => (startY.current = e.touches[0].clientY)}
          onTouchMove={(e) => startY.current !== null && setDrag(Math.max(0, e.touches[0].clientY - startY.current))}
          onTouchEnd={() => {
            if (drag > 90) onClose()
            setDrag(0)
            startY.current = null
          }}
        >
          <span />
        </div>
        <header className="sheet-head">
          {title && <h2 id={id}>{title}</h2>}
          <button className="icon-btn sheet-close" onClick={onClose} aria-label={t('c.close')}>
            <Icon name="close" size={20} />
          </button>
        </header>
        <div className="sheet-body">{children}</div>
        {footer && <footer className="sheet-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}

// ---------------------------------------------------------------- bits
export function Spinner({ label }: { label?: string }) {
  return (
    <div className="spinner-wrap" role="status">
      <span className="spinner" aria-hidden />
      {label && <span>{label}</span>}
    </div>
  )
}

export function Empty({ icon, title, hint, action }: { icon: IconName; title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon name={icon} size={26} />
      </span>
      <h3>{title}</h3>
      {hint && <p>{hint}</p>}
      {action}
    </div>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string; icon?: IconName }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={o.value === value} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.icon && <Icon name={o.icon} size={16} />}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  )
}

export function Field({ label, hint, error, children }: { label: string; hint?: React.ReactNode; error?: string | null; children: React.ReactNode }) {
  return (
    <label className={`field${error ? ' field--error' : ''}`}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <small className="field-error">{error}</small> : hint ? <small className="field-hint">{hint}</small> : null}
    </label>
  )
}

export function Avatar({ name, size = 36 }: { name?: string | null; size?: number }) {
  const initials = (name || '?')
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
  let h = 0
  for (const c of name ?? '') h = (h * 31 + c.charCodeAt(0)) % 360
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${h} 45% 88%)`, color: `hsl(${h} 45% 28%)` }} aria-hidden>
      {initials}
    </span>
  )
}

export function Chip({ tone = 'neutral', children }: { tone?: 'neutral' | 'green' | 'amber' | 'blue' | 'red'; children: React.ReactNode }) {
  return <span className={`chip chip--${tone}`}>{children}</span>
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const { t } = useApp()
  return (
    <div className="search">
      <Icon name="search" size={17} />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} enterKeyHint="search" />
      {value && (
        <button onClick={() => onChange('')} aria-label={t('c.close')}>
          <Icon name="close" size={15} />
        </button>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- app chrome
export function TopBar({ title, back, right, sub }: { title: React.ReactNode; back?: string | (() => void); right?: React.ReactNode; sub?: React.ReactNode }) {
  const router = useRouter()
  const { t } = useApp()
  return (
    <header className="topbar">
      {back && (
        <button className="icon-btn" aria-label={t('c.back')} onClick={() => (typeof back === 'function' ? back() : window.history.length > 1 ? router.back() : router.push(back))}>
          <Icon name="back" size={22} />
        </button>
      )}
      <div className="topbar-title">
        <h1>{title}</h1>
        {sub && <div className="topbar-sub">{sub}</div>}
      </div>
      {right && <div className="topbar-right">{right}</div>}
    </header>
  )
}

/** Website picker shown in the top bar when someone works on more than one site. */
export function SitePicker() {
  const { sites, site, setSiteId, t } = useApp()
  const [open, setOpen] = useState(false)
  if (sites.length < 2) return null
  return (
    <>
      <button className="site-pill" onClick={() => setOpen(true)} aria-label={t('nav.switchSite')}>
        <Icon name="globe" size={15} />
        <span>{site?.name}</span>
        <Icon name="chevron" size={14} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('nav.switchSite')}>
        <div className="list">
          {sites.map((s) => (
            <button key={String(s.id)} className="row" onClick={() => (setSiteId(s.id), setOpen(false))}>
              <span className="row-icon">
                <Icon name="globe" size={18} />
              </span>
              <span className="row-main">
                <b>{s.name}</b>
                <small>{hostOf(s.previewUrl)}</small>
              </span>
              {String(s.id) === String(site?.id) && <Icon name="check" size={18} />}
            </button>
          ))}
        </div>
      </Sheet>
    </>
  )
}

export const hostOf = (u: string) => {
  try {
    return new URL(u).host
  } catch {
    return u
  }
}

const TABS: { href: string; icon: IconName; key: 'nav.home' | 'nav.pages' | 'nav.photos' | 'nav.team' | 'nav.account'; team?: boolean }[] = [
  { href: '/app', icon: 'home', key: 'nav.home' },
  { href: '/app/pages', icon: 'pages', key: 'nav.pages' },
  { href: '/app/photos', icon: 'image', key: 'nav.photos' },
  { href: '/app/team', icon: 'users', key: 'nav.team', team: true },
  { href: '/app/account', icon: 'user', key: 'nav.account' },
]

/** Signed-in frame: tab bar (phones) or side rail (tablets/computers), offline banner, sign-in gate. */
export function Shell({ children, bare }: { children: React.ReactNode; bare?: boolean }) {
  const { me, ready, t, online, canManageTeam, sites } = useApp()
  const pathname = usePathname()
  const router = useRouter()
  const wasOffline = useRef(false)
  const { toast } = useApp()

  useEffect(() => {
    if (ready && !me) router.replace(`/app/login?next=${encodeURIComponent(pathname + window.location.search)}`)
  }, [ready, me, router, pathname])

  useEffect(() => {
    if (!online) wasOffline.current = true
    else if (wasOffline.current) {
      wasOffline.current = false
      toast(t('c.backOnline'), 'info')
    }
  }, [online, toast, t])

  if (!ready || !me) return <Spinner />

  const tabs = TABS.filter((x) => !x.team || canManageTeam)
  const active = (href: string) => (href === '/app' ? pathname === '/app' : pathname.startsWith(href))

  return (
    <div className={`shell${bare ? ' shell--bare' : ''}`}>
      {!bare && (
        <nav className="rail" aria-label="Main">
          <div className="rail-brand">
            <BrandMark />
          </div>
          {tabs.map((x) => (
            <Link key={x.href} href={x.href} className={`rail-link${active(x.href) ? ' on' : ''}`} aria-current={active(x.href) ? 'page' : undefined}>
              <Icon name={x.icon} size={22} />
              <span>{t(x.key)}</span>
            </Link>
          ))}
        </nav>
      )}
      <div className="shell-main">
        {!online && (
          <div className="banner banner--offline" role="status">
            <Icon name="offline" size={16} /> {t('c.offline')}
          </div>
        )}
        {sites.length === 0 && !bare ? <Empty icon="globe" title={t('home.noSites')} hint={t('home.noSitesHint')} /> : children}
      </div>
      {!bare && (
        <nav className="tabbar" aria-label="Main">
          {tabs.map((x) => (
            <Link key={x.href} href={x.href} className={active(x.href) ? 'on' : ''} aria-current={active(x.href) ? 'page' : undefined}>
              <Icon name={x.icon} size={22} />
              <span>{t(x.key)}</span>
            </Link>
          ))}
        </nav>
      )}
    </div>
  )
}

export function BrandMark({ size = 36 }: { size?: number }) {
  const [brand, setBrand] = useState<{ name: string; logo: string }>({ name: '', logo: '' })
  useEffect(() => {
    const el = document.querySelector('meta[name="application-name"]')
    const logo = document.querySelector('meta[name="cms-brand-logo"]')
    setBrand({ name: el?.getAttribute('content') ?? '', logo: logo?.getAttribute('content') ?? '' })
  }, [])
  if (brand.logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={brand.logo} alt="" width={size} height={size} className="brand-mark" style={{ objectFit: 'contain' }} />
  }
  return (
    <span className="brand-mark" style={{ width: size, height: size, fontSize: size * 0.48 }} aria-hidden>
      {brand.name.charAt(0) || '·'}
    </span>
  )
}
