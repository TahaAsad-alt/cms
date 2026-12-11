'use client'
import { useState } from 'react'
import { Text, Img, CmsLink, List, keyScope } from '@cms/react'
import { CtaPill } from '@/components/CtaPill'
import s from './Chapters.module.css'
import { chaptersDefaults, type ChaptersContent } from './defaults'

export type ChaptersProps = {
  /** Key prefix in the CMS. Change it to place a second Chapters (e.g. "about.chapters"). */
  prefix?: string
  /** Override any in-code default for this placement. */
  defaults?: Partial<ChaptersContent>
}

export function Chapters({ prefix = 'home.chapters', defaults }: ChaptersProps) {
  const k = keyScope(prefix)
  const content = { ...chaptersDefaults, ...defaults }
  const [active, setActive] = useState<string>(content.initialActive)

  return (
    <section className={s.section}>
      <img src="/assets/chapters/glow.svg" alt="" aria-hidden width={1315} height={1315} className={`${s.glow} ${s.glowA}`} />
      <img src="/assets/chapters/glow.svg" alt="" aria-hidden width={1315} height={1315} className={`${s.glow} ${s.glowB}`} />

      <div className={s.inner}>
        <h2 className={`h1 ${s.title}`}>
          <Text k={k('titleA')}>{content.titleA}</Text>
          <Text k={k('titleB')} className={s.green}>{content.titleB}</Text>
        </h2>

        <div className={s.mapClip}>
          <div className={s.map}>
            <Img k={k('map')} src={content.map.src} alt={content.map.alt} className={s.mapImg} />
            <List k={k('dots')} items={content.chapters} className={s.dots}>
              {(item) => {
                const d = item.d
                const open = active === item.id
                return (
                  <div
                    className={`${s.dot} ${open ? s.open : ''}`}
                    style={{ left: `${d.x}%`, top: `${d.y}%`, ['--i' as string]: item.index }}
                    onMouseEnter={() => setActive(item.id)}
                    onFocus={() => setActive(item.id)}
                  >
                    <button type="button" className={s.dotBtn} aria-expanded={open} onClick={() => setActive(item.id)}>
                      <img src="/assets/chapters/chapter-dot.svg" alt="" width={21} height={21} />
                      <span className="sr-only">{d.name}</span>
                    </button>
                    <div className={s.tooltip} role="tooltip">
                      <div className={s.tipHead}>
                        <Text k={item.key('name')} className={s.tipName}>{d.name}</Text>
                        {d.flag && <Img k={item.key('flag')} src={d.flag} alt="" className={s.flag} />}
                      </div>
                      <CmsLink
                        k={item.key('link')}
                        href={d.href}
                        className={s.tipLink}
                        after={<img src="/assets/chapters/link-arrow.svg" alt="" width={9} height={7} className={s.tipArrow} />}
                      >
                        {content.linkLabel}
                      </CmsLink>
                      <img src="/assets/chapters/tooltip-tip.svg" alt="" width={10} height={8} className={s.tip} />
                    </div>
                  </div>
                )
              }}
            </List>
          </div>
        </div>

        <CtaPill k={k('cta')} href={content.cta.href} arrowSrc="/assets/chapters/arrow-coral.svg" color="var(--coral)" className={s.cta}>
          {content.cta.label}
        </CtaPill>
      </div>
    </section>
  )
}
