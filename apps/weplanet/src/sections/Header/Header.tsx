'use client'
import { useEffect, useState } from 'react'
import { Text, Img, CmsLink, List, keyScope } from '@cms/react'
import { CtaPill } from '@/components/CtaPill'
import s from './Header.module.css'
import { headerDefaults, type HeaderContent } from './defaults'

export type HeaderProps = {
  /** Key prefix in the CMS. */
  prefix?: string
  /** Override any in-code default for this placement. */
  defaults?: Partial<HeaderContent>
}

export function Header({ prefix = 'global.header', defaults }: HeaderProps) {
  const k = keyScope(prefix)
  const d = { ...headerDefaults, ...defaults }
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open])

  return (
    <header className={`${s.header} ${open ? s.isOpen : ''}`}>
      <div className={s.bar}>
        <button type="button" className={s.menuBtn} aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen((o) => !o)}>
          <span className={s.burger} aria-hidden>
            {open ? (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="#FFFCF5" strokeWidth="2" strokeLinecap="round" /></svg>
            ) : (
              <img src="/assets/header/burger.svg" alt="" width={24} height={24} />
            )}
          </span>
          <Text k={k('menuLabel')}>{d.menuLabel}</Text>
        </button>

        <a href="/" className={s.logo} aria-label="WePlanet home">
          <Img k={k('logo')} src={d.logo.src} alt={d.logo.alt} className={s.logoWord} />
          <img src="/assets/header/logo-mark.svg" alt="" className={s.logoMark} />
        </a>

        <div className={s.utils}>
          <div className={s.lang}>
            <img src="/assets/header/globe.svg" alt="" width={18} height={18} className={s.globe} />
            <CmsLink k={k('langEn')} href={d.langEn.href} className={s.langActive}>{d.langEn.label}</CmsLink>
            <span className={s.slash}>/</span>
            <CmsLink k={k('langNl')} href={d.langNl.href} className={s.langOther}>{d.langNl.label}</CmsLink>
          </div>
          <CtaPill k={k('cta')} href={d.cta.href} arrowSrc="/assets/header/arrow-light-purple.svg" color="var(--light-purple)" textColor="var(--deep-purple)" className={s.cta}>
            {d.cta.label}
          </CtaPill>
        </div>
      </div>

      <div id="site-menu" className={s.panel} hidden={!open}>
        <nav aria-label="Main">
          <List k={k('nav')} items={d.nav} as="ul" className={s.navList}>
            {(item) => (
              <li className={s.navItem}>
                <CmsLink k={item.key('link')} href={item.d.href} className={s.navLink} onClick={() => setOpen(false)}>
                  {item.d.label}
                </CmsLink>
              </li>
            )}
          </List>
        </nav>
        <div className={s.panelCta}>
          <CtaPill k={k('cta')} href={d.cta.href} arrowSrc="/assets/header/arrow-light-purple.svg" color="var(--light-purple)" textColor="var(--deep-purple)">
            {d.cta.label}
          </CtaPill>
        </div>
      </div>
    </header>
  )
}
