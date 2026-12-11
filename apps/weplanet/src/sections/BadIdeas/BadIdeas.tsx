'use client'
import { CmsLink, Img, List, Text, keyScope } from '@cms/react'
import { CtaPill } from '@/components/CtaPill'
import s from './BadIdeas.module.css'
import { badIdeasDefaults, type BadIdeasContent } from './defaults'

export type BadIdeasProps = {
  /** Key prefix in the CMS. Change it to place a second BadIdeas section. */
  prefix?: string
  /** Override any in-code default for this placement. */
  defaults?: Partial<BadIdeasContent>
}

export function BadIdeas({ prefix = 'home.badideas', defaults }: BadIdeasProps) {
  const k = keyScope(prefix)
  const d = { ...badIdeasDefaults, ...defaults }
  return (
    <section className={s.section}>
      <div className={s.inner}>
        <div className={s.intro}>
          <h2 className={`h2 ${s.title}`}>
            <Text k={k('titleA')}>{d.titleA}</Text>
            <Text k={k('titleB')} className={s.accent}>{d.titleB}</Text>
          </h2>
          <Text k={k('subtitle')} as="p" className={`text-lg ${s.subtitle}`}>{d.subtitle}</Text>

          <div className={s.listen}>
            <Text k={k('listenLabel')} as="p" className={`eyebrow ${s.listenLabel}`}>{d.listenLabel}</Text>
            <List k={k('platforms')} items={d.platforms} className={s.platforms}>
              {(item) => (
                <div className={s.platform}>
                  <CmsLink
                    k={item.key('link')}
                    href={item.d.href}
                    aria-label={item.d.name}
                    className={s.platformLink}
                    before={<Img k={item.key('icon')} src={item.d.icon} alt={item.d.name} width={item.d.w} height={item.d.h} className={s.platformIcon} />}
                  />
                </div>
              )}
            </List>
          </div>

          <div className={s.host}>
            <div className={s.hostPhoto}>
              <Img k={k('hostPhoto')} src={d.hostPhoto.src} alt={d.hostPhoto.alt} />
            </div>
            <Text k={k('hostText')} as="p" className={`text-sm ${s.hostText}`}>
              {d.hostText}
            </Text>
          </div>
        </div>

        <List k={k('episodes')} items={d.episodes} className={s.grid}>
          {(item) => (
            <article className={s.card}>
              <a href={item.d.href} className={s.thumb} aria-label={item.d.title}>
                <Img k={item.key('image')} src={item.d.img} alt="" />
                <span className={s.thumbTint} aria-hidden />
              </a>
              <div className={s.cardText}>
                <div className={s.meta}>
                  <Text k={item.key('tag')} className={`eyebrow-sm ${s.tag}`}>{item.d.tag}</Text>
                  <Text k={item.key('date')} className={s.date}>{item.d.date}</Text>
                </div>
                <Text k={item.key('title')} as="h3" className={`h5 ${s.cardTitle}`}>{item.d.title}</Text>
              </div>
            </article>
          )}
        </List>

        <div className={s.cta}>
          <CtaPill k={k('cta')} href={d.cta.href} color="var(--dark-green)" arrowSrc={d.cta.arrowSrc}>{d.cta.label}</CtaPill>
        </div>
      </div>
    </section>
  )
}
