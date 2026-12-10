'use client'
import { useState } from 'react'
import { Text, Img, CmsLink, List } from '@cms/react'
import { CtaPill } from '@/components/CtaPill'
import s from './Chapters.module.css'

type Chapter = {
  id: string
  name: string
  /** position of the dot on the map, in % of the map box */
  x: number
  y: number
  flag?: string
}

const chapters: Chapter[] = [
  { id: 'alaska', name: 'Alaska', x: 4.55, y: 15.81 },
  { id: 'canada', name: 'Canada', x: 11.54, y: 21.64 },
  { id: 'usa', name: 'United States', x: 19.32, y: 32.01 },
  { id: 'greenland', name: 'Greenland', x: 32.02, y: 10.95 },
  { id: 'venezuela', name: 'Venezuela', x: 25.82, y: 56.97 },
  { id: 'colombia', name: 'Colombia', x: 20.51, y: 62.48 },
  { id: 'ecuador', name: 'Ecuador', x: 19.08, y: 65.39 },
  { id: 'bolivia', name: 'Bolivia', x: 22.97, y: 71.06 },
  { id: 'brazil', name: 'Brazil', x: 28.92, y: 73.01 },
  { id: 'argentina', name: 'Argentina', x: 22.73, y: 98.29 },
  { id: 'ghana', name: 'Ghana', x: 42.73, y: 48.38 },
  { id: 'nigeria', name: 'Nigeria', x: 47.26, y: 46.11 },
  { id: 'kenya', name: 'Kenya', x: 58.85, y: 50.16 },
  { id: 'south-africa', name: 'South Africa', x: 48.69, y: 72.36 },
  { id: 'germany', name: 'Germany', x: 50.67, y: 16.46 },
  { id: 'mongolia', name: 'Mongolia', x: 70.6, y: 26.49 },
  { id: 'south-korea', name: 'South Korea', x: 80.2, y: 38.33 },
  { id: 'australia', name: 'Australia', x: 78.69, y: 77.38, flag: '/assets/chapters/flag-au.png' },
]

export function Chapters() {
  const [active, setActive] = useState<string>('australia')

  return (
    <section className={s.section}>
      <img src="/assets/chapters/glow.svg" alt="" aria-hidden width={1315} height={1315} className={`${s.glow} ${s.glowA}`} />
      <img src="/assets/chapters/glow.svg" alt="" aria-hidden width={1315} height={1315} className={`${s.glow} ${s.glowB}`} />

      <div className={s.inner}>
        <h2 className={`h1 ${s.title}`}>
          <Text k="home.chapters.titleA">Our </Text>
          <Text k="home.chapters.titleB" className={s.green}>chapters</Text>
        </h2>

        <div className={s.mapClip}>
          <div className={s.map}>
            <Img k="home.chapters.map" src="/assets/chapters/world-map.svg" alt="World map" className={s.mapImg} />
            <List k="home.chapters.dots" items={chapters} className={s.dots}>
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
                        href="#"
                        className={s.tipLink}
                        after={<img src="/assets/chapters/link-arrow.svg" alt="" width={9} height={7} className={s.tipArrow} />}
                      >
                        See our work
                      </CmsLink>
                      <img src="/assets/chapters/tooltip-tip.svg" alt="" width={10} height={8} className={s.tip} />
                    </div>
                  </div>
                )
              }}
            </List>
          </div>
        </div>

        <CtaPill k="home.chapters.cta" href="#" arrowSrc="/assets/chapters/arrow-coral.svg" color="var(--coral)" className={s.cta}>
          Find Your Chapter
        </CtaPill>
      </div>
    </section>
  )
}
