'use client'
import { CmsLink, Img, List, Text } from '@cms/react'
import { useState, type FormEvent } from 'react'
import s from './Footer.module.css'

const A = '/assets/footer'

const socials = [
  { id: 'youtube', name: 'YouTube', icon: `${A}/social-0.svg` },
  { id: 'linkedin', name: 'LinkedIn', icon: `${A}/social-1.svg` },
  { id: 'facebook', name: 'Facebook', icon: `${A}/social-2.svg` },
  { id: 'instagram', name: 'Instagram', icon: `${A}/social-3.svg` },
  { id: 'x', name: 'X', icon: `${A}/social-4.svg` },
  { id: 'tiktok', name: 'TikTok', icon: `${A}/social-5.svg` },
]

const columns = [
  { id: 'explore', title: 'Explore', links: ['Missions', 'Campaigns', 'Impact', 'Library'] },
  { id: 'about', title: 'About', links: ['Who we are', 'Chapters', 'People', 'Work with us'] },
  { id: 'involved', title: 'Get involved', links: ['Join', 'Donate', 'For foundations'] },
]
const toItems = (labels: string[]) => labels.map((label) => ({ id: label.toLowerCase().replace(/[^a-z0-9]+/g, '-'), label }))

const legal = toItems(['Privacy policy', 'Cookie policy', 'Transparency', 'Statutes', 'Press corner'])

export function Footer() {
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
                <Img k="global.footer.logo" src={`${A}/logo.svg`} alt="WePlanet" className={s.logoImg} />
              </a>
              <Text k="global.footer.tagline" as="p" className={s.tagline}>
                A global grassroots movement of scientists and citizens campaigning for scalable, science-backed solutions.
              </Text>
            </div>
            <List k="global.footer.socials" items={socials} className={s.socials}>
              {(item) => (
                <CmsLink
                  k={item.key('link')}
                  href="#"
                  aria-label={item.d.name}
                  className={s.social}
                  before={<Img k={item.key('icon')} src={item.d.icon} alt={item.d.name} width={24} height={24} />}
                />
              )}
            </List>
          </div>

          <List k="global.footer.columns" items={columns} as="nav" className={s.nav} aria-label="Footer">
            {(col) => (
              <div className={s.col}>
                <Text k={col.key('title')} as="p" className={s.colTitle}>{col.d.title}</Text>
                <List k={col.key('links')} items={toItems(col.d.links)} className={s.colLinks}>
                  {(link) => (
                    <CmsLink k={link.key('link')} href="#" className={s.navLink}>{link.d.label}</CmsLink>
                  )}
                </List>
              </div>
            )}
          </List>

          <div className={s.news}>
            <div className={s.newsText}>
              <Text k="global.footer.newsletterTitle" as="p" className={s.newsTitle}>Join the movement</Text>
              <Text k="global.footer.newsletterText" as="p" className={s.newsBody}>Join the optimistic environmentalists the planet needs.</Text>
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
                {!email && <Text k="global.footer.newsletterPlaceholder" className={s.placeholder}>Your email</Text>}
              </label>
              <button type="submit" className={s.submit} aria-label="Subscribe">
                <img src={`${A}/submit.svg`} alt="" width={40} height={40} />
              </button>
              {sent && <Text k="global.footer.newsletterThanks" className={s.thanks}>Thanks for joining!</Text>}
            </form>
          </div>
        </div>

        <div className={s.legal}>
          <div className={s.legalLinks}>
            <Text k="global.footer.copyright" className={s.legalItem}>© 2026 WePlanet</Text>
            <List k="global.footer.legal" items={legal} className={s.legalList}>
              {(item) => (
                <CmsLink k={item.key('link')} href="#" className={s.legalItem}>{item.d.label}</CmsLink>
              )}
            </List>
          </div>
          <div className={s.lang}>
            <CmsLink k="global.footer.langCurrent" href="#" className={s.langActive}>English</CmsLink>
            <span className={s.langSep} aria-hidden>/</span>
            <CmsLink k="global.footer.langOther" href="#" className={s.langOther}>Nederlands</CmsLink>
          </div>
        </div>
      </div>
    </footer>
  )
}
