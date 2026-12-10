'use client'
import { useEffect, useState } from 'react'
import { Text, RichText, Img, List } from '@cms/react'
import { CtaPill } from '@/components/CtaPill'
import s from './Panes.module.css'

type Pane = {
  id: string
  num: string
  titleA: string
  titleB: string
  subtitle?: string
  body: string
  cta: string
  /** generated background: gradient glow under a noise grain (CSS background value) */
  glow: string
  bgColor: string
  bgOpacity: number
  bgOverlay: boolean
  cutout: string
  cutoutAlt: string
}

const panes: Pane[] = [
  {
    id: 'energy',
    num: '01 / 03',
    titleA: 'Energy',
    titleB: 'Abundance',
    body:
      '<p>Energy is the lifeblood of modern societies. To defossilize industry, power our heatpumps, electric cars, YouTube, Netflix, who knows how many data centres, and take carbon out of the air… we need clean power.</p>' +
      '<p><strong>We need energy abundance.</strong></p>' +
      '<p>Scarcity keeps energy expensive, stalls climate progress and leaves billions locked out of modern life. We can’t decarbonize by asking people to use less.</p>' +
      '<p><strong>Yet we’re still in a tug of war between nuclear and renewables, letting fossils fill the gap…</strong></p>',
    cta: 'Read more',
    glow: 'linear-gradient(90deg, #a57df6 0%, #9e78ec 45%, #9770e3 100%)',
    bgColor: '#b18dff',
    bgOpacity: 1,
    bgOverlay: false,
    cutout: '/assets/panes/energy-cutout.png',
    cutoutAlt: 'Nuclear power plant cooling tower',
  },
  {
    id: 'food',
    num: '02 / 03',
    titleA: 'Reboot',
    titleB: 'Food',
    body:
      '<p>Food is how we shape the planet. Farming already covers half of the habitable land on Earth, and we will need to feed billions more people in the decades ahead.</p>' +
      '<p><strong>We need to reboot food.</strong></p>' +
      '<p>Science and innovation can help us grow more on less land, cut emissions and give space back to nature.</p>' +
      '<p><strong>Yet fear of new technologies keeps the best tools locked away…</strong></p>',
    cta: 'Read more',
    glow: 'linear-gradient(90deg, #00664c 0%, #097c64 50%, #077860 100%)',
    bgColor: '#016c53',
    bgOpacity: 0.7,
    bgOverlay: true,
    cutout: '/assets/panes/food-cutout.png',
    cutoutAlt: 'Fruit tree',
  },
  {
    id: 'climate',
    num: '03 / 03',
    titleA: 'Stop',
    titleB: 'at 2°',
    subtitle: 'Stabilize Climate',
    body:
      '<p>Every tenth of a degree matters. Holding warming below 2° means cutting emissions fast while protecting the people and ecosystems most at risk.</p>' +
      '<p><strong>We need to stabilize the climate.</strong></p>' +
      '<p>That takes every clean technology we have, deployed at speed and at scale, not ideological fights over which ones are allowed.</p>' +
      '<p><strong>Yet the climate debate is still stuck on slogans instead of solutions…</strong></p>',
    cta: 'Read more',
    glow: 'linear-gradient(90deg, #d34639 0%, #d74c42 50%, #d4483f 100%)',
    bgColor: '#e05a4e',
    bgOpacity: 0.8,
    bgOverlay: true,
    cutout: '/assets/panes/climate-cutout.png',
    cutoutAlt: 'Cracked, overheated Earth',
  },
]

function useIsStacked() {
  const [stacked, setStacked] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const update = () => setStacked(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  return stacked
}

export function Panes() {
  const stacked = useIsStacked()
  const [active, setActive] = useState<string | null>(null)
  // Stacked (tablet/mobile) layout is an accordion with the first pane open by default.
  const firstId = panes[0].id
  const current = stacked ? (active ?? firstId) : active

  return (
    <section className={s.section} onMouseLeave={() => !stacked && setActive(null)}>
      <List k="home.panes.items" items={panes} className={`${s.panes} ${current ? s.hasOpen : ''}`}>
        {(item) => {
          const d = item.d
          const id = item.id
          const state = current === id ? 'open' : current ? 'narrow' : 'closed'
          return (
            <article
              className={s.pane}
              data-state={state}
              style={{ ['--pane-bg' as string]: d.bgColor }}
              onMouseEnter={() => !stacked && setActive(id)}
              onFocus={() => !stacked && setActive(id)}
            >
              <div className={s.bg} style={{ opacity: d.bgOpacity, ['--pane-glow' as string]: d.glow }} aria-hidden>
                {d.bgOverlay && <div className={s.bgOverlay} />}
              </div>

              <div className={s.visual} aria-hidden>
                <img src="/assets/panes/halo.svg" alt="" width={378} height={378} className={s.halo} />
                <Img k={item.key('cutout')} src={d.cutout} alt={d.cutoutAlt} className={s.cutout} />
              </div>

              <header className={s.head}>
                <Text k={item.key('number')} as="p" className={s.num}>{d.num}</Text>
                <h3 className={s.title}>
                  <Text k={item.key('titleA')} className={s.titleLine}>{d.titleA}</Text>
                  <Text k={item.key('titleB')} className={s.titleLine}>{d.titleB}</Text>
                </h3>
                {d.subtitle && <Text k={item.key('subtitle')} as="p" className={s.subtitle}>{d.subtitle}</Text>}
              </header>

              <div className={s.copy} id={`pane-${id}-copy`} aria-hidden={state !== 'open'}>
                <RichText k={item.key('body')} as="div" html={d.body} className={s.body} />
                <CtaPill
                  k={item.key('cta')}
                  href="#"
                  arrowSrc="/assets/panes/arrow-cream.svg"
                  color="var(--cream)"
                  textColor="var(--deep-purple)"
                  className={s.cta}
                >
                  {d.cta}
                </CtaPill>
              </div>

              <button
                type="button"
                className={s.toggle}
                aria-expanded={state === 'open'}
                aria-controls={`pane-${id}-copy`}
                onClick={() => setActive(state === 'open' && !stacked ? null : id)}
              >
                <img src="/assets/panes/open.svg" alt="" width={52} height={52} className={s.toggleIcon} />
                <Text k="home.panes.expandLabel" className={`${s.toggleLabel} button-text`}>Expand</Text>
                <span className="sr-only">{`${d.titleA} ${d.titleB}`}</span>
              </button>
            </article>
          )
        }}
      </List>
    </section>
  )
}
