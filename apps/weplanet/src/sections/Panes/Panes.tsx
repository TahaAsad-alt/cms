'use client'
import { useEffect, useState } from 'react'
import { Text, RichText, Img, List, keyScope } from '@cms/react'
import { CtaPill } from '@/components/CtaPill'
import s from './Panes.module.css'
import { panesDefaults, type PanesContent } from './defaults'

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

export type PanesProps = {
  /** Key prefix in the CMS. Change it to place a second Panes (e.g. "about.panes"). */
  prefix?: string
  /** Override any in-code default for this placement. */
  defaults?: Partial<PanesContent>
}

export function Panes({ prefix = 'home.panes', defaults }: PanesProps) {
  const k = keyScope(prefix)
  const content = { ...panesDefaults, ...defaults }
  const stacked = useIsStacked()
  const [active, setActive] = useState<string | null>(null)
  // Stacked (tablet/mobile) layout is an accordion with the first pane open by default.
  const firstId = content.items[0].id
  const current = stacked ? (active ?? firstId) : active

  return (
    <section className={s.section} onMouseLeave={() => !stacked && setActive(null)}>
      <List k={k('items')} items={content.items} className={`${s.panes} ${current ? s.hasOpen : ''}`}>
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
                  href={d.href}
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
                <Text k={k('expandLabel')} className={`${s.toggleLabel} button-text`}>{content.expandLabel}</Text>
                <span className="sr-only">{`${d.titleA} ${d.titleB}`}</span>
              </button>
            </article>
          )
        }}
      </List>
    </section>
  )
}
