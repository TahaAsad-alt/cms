'use client'
import { useEffect, useState } from 'react'
import { Text, Img, CmsLink, List } from '@cms/react'
import { CtaPill } from '@/components/CtaPill'
import s from './Header.module.css'

const nav = [
  { id: 'missions', label: 'Our missions' },
  { id: 'campaigns', label: 'Campaigns' },
  { id: 'chapters', label: 'Chapters' },
  { id: 'reports', label: 'Reports' },
  { id: 'about', label: 'About us' },
  { id: 'involved', label: 'Get involved' },
]

export function Header() {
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
          <Text k="global.header.menuLabel">Menu</Text>
        </button>

        <a href="/" className={s.logo} aria-label="WePlanet home">
          <Img k="global.header.logo" src="/assets/header/logo-word.svg" alt="WePlanet" className={s.logoWord} />
          <img src="/assets/header/logo-mark.svg" alt="" className={s.logoMark} />
        </a>

        <div className={s.utils}>
          <div className={s.lang}>
            <img src="/assets/header/globe.svg" alt="" width={18} height={18} className={s.globe} />
            <CmsLink k="global.header.langEn" href="#" className={s.langActive}>EN</CmsLink>
            <span className={s.slash}>/</span>
            <CmsLink k="global.header.langNl" href="#" className={s.langOther}>NL</CmsLink>
          </div>
          <CtaPill k="global.header.cta" href="#" arrowSrc="/assets/header/arrow-light-purple.svg" color="var(--light-purple)" textColor="var(--deep-purple)" className={s.cta}>
            Donate
          </CtaPill>
        </div>
      </div>

      <div id="site-menu" className={s.panel} hidden={!open}>
        <nav aria-label="Main">
          <List k="global.header.nav" items={nav} as="ul" className={s.navList}>
            {(item) => (
              <li className={s.navItem}>
                <CmsLink k={item.key('link')} href="#" className={s.navLink} onClick={() => setOpen(false)}>
                  {item.d.label}
                </CmsLink>
              </li>
            )}
          </List>
        </nav>
        <div className={s.panelCta}>
          <CtaPill k="global.header.cta" href="#" arrowSrc="/assets/header/arrow-light-purple.svg" color="var(--light-purple)" textColor="var(--deep-purple)">
            Donate
          </CtaPill>
        </div>
      </div>
    </header>
  )
}
