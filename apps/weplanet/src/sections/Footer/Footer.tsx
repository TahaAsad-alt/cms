'use client'
import { CmsLink, Img, List, Text, keyScope } from '@cms/react'
import { useState, type FormEvent } from 'react'
import s from './Footer.module.css'
import { footerDefaults, type FooterContent } from './defaults'

/** Decorative (non-CMS) assets. */
const A = '/assets/footer'

export type FooterProps = {
  /** Key prefix in the CMS. */
  prefix?: string
  /** Override any in-code default for this placement. */
  defaults?: Partial<FooterContent>
}

export function Footer({ prefix = 'global.footer', defaults }: FooterProps) {
  const k = keyScope(prefix)
  const d = { ...footerDefaults, ...defaults }
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (email) setSent(true)
  }

  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <div className={s.top}>
          <div className={s.brand}>
            <div className={s.brandText}>
              <a href="/" className={s.logo} aria-label="WePlanet home">
                <img src={`${A}/logo-mark.svg`} alt="" className={s.logoMark} />
                <Img k={k('logo')} src={d.logo.src} alt={d.logo.alt} className={s.logoImg} />
              </a>
              <Text k={k('tagline')} as="p" className={s.tagline}>
                {d.tagline}
              </Text>
            </div>
            <List k={k('socials')} items={d.socials} className={s.socials}>
              {(item) => (
                <CmsLink
                  k={item.key('link')}
                  href={item.d.href}
                  aria-label={item.d.name}
                  className={s.social}
                  before={<Img k={item.key('icon')} src={item.d.icon} alt={item.d.name} width={24} height={24} />}
                />
              )}
            </List>
          </div>

          <List k={k('columns')} items={d.columns} as="nav" className={s.nav} aria-label="Footer">
            {(col) => (
              <div className={s.col}>
                <Text k={col.key('title')} as="p" className={s.colTitle}>{col.d.title}</Text>
                <List k={col.key('links')} items={col.d.links} className={s.colLinks}>
                  {(link) => (
                    <CmsLink k={link.key('link')} href={link.d.href} className={s.navLink}>{link.d.label}</CmsLink>
                  )}
                </List>
              </div>
            )}
          </List>

          <div className={s.news}>
            <div className={s.newsText}>
              <Text k={k('newsletterTitle')} as="p" className={s.newsTitle}>{d.newsletterTitle}</Text>
              <Text k={k('newsletterText')} as="p" className={s.newsBody}>{d.newsletterText}</Text>
            </div>
            <form className={s.field} onSubmit={onSubmit} noValidate>
              <label className={s.fieldLabel}>
                <input
                  type="email"
                  className={s.input}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    setSent(false)
                  }}
                  aria-label="Your email"
                />
                {!email && <Text k={k('newsletterPlaceholder')} className={s.placeholder}>{d.newsletterPlaceholder}</Text>}
              </label>
              <button type="submit" className={s.submit} aria-label="Subscribe">
                <img src={`${A}/submit.svg`} alt="" width={40} height={40} />
              </button>
              {sent && <Text k={k('newsletterThanks')} className={s.thanks}>{d.newsletterThanks}</Text>}
            </form>
          </div>
        </div>

        <div className={s.legal}>
          <div className={s.legalLinks}>
            <Text k={k('copyright')} className={s.legalItem}>{d.copyright}</Text>
            <List k={k('legal')} items={d.legal} className={s.legalList}>
              {(item) => (
                <CmsLink k={item.key('link')} href={item.d.href} className={s.legalItem}>{item.d.label}</CmsLink>
              )}
            </List>
          </div>
          <div className={s.lang}>
            <CmsLink k={k('langCurrent')} href={d.langCurrent.href} className={s.langActive}>{d.langCurrent.label}</CmsLink>
            <span className={s.langSep} aria-hidden>/</span>
            <CmsLink k={k('langOther')} href={d.langOther.href} className={s.langOther}>{d.langOther.label}</CmsLink>
          </div>
        </div>
      </div>
    </footer>
  )
}
