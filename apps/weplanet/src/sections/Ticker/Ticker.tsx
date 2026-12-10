'use client'
import { Text, List, useCmsValue, type ListValue, type ListItemRef, type TextValue } from '@cms/react'
import s from './Ticker.module.css'

type Item = { id: string; num: string; label: string }

const defaults: Item[] = [
  { id: 'campaigns', num: '72+', label: 'Campaigns' },
  { id: 'reports', num: 'XX', label: 'Reports' },
  { id: 'scientists', num: '75+', label: 'Scientists engaged' },
  { id: 'chapters', num: 'XX', label: 'Active chapter countries' },
  { id: 'media', num: 'XX', label: 'Media mentions' },
  { id: 'petition', num: '754,060', label: 'Petition signatures' },
]

const variants = {
  green: { bullet: '/assets/ticker/bullet-green.svg', cls: s.green },
  purple: { bullet: '/assets/ticker/bullet-purple.svg', cls: s.purple },
} as const

export type TickerProps = {
  /** CMS key prefix; the items list lives at `${cmsKey}.items` */
  cmsKey?: string
  /** green (dark green band, first instance) or purple (mid purple band, second instance 2516:11013) */
  variant?: keyof typeof variants
  /** pull the following section up underneath the band, as in the design (Hero → Ticker → Champions) */
  overlapNext?: boolean
  /** how far the band is pulled up over the previous section (CSS length). Design: 5.97vw + 7px after the hero, 25px after Conversations */
  pull?: string
}

/** Read-only visual copy of one item (used for the seamless loop half, not editable). */
function CloneItem({ listKey, id, base, bullet }: { listKey: string; id: string; base?: Item; bullet: string }) {
  const num = useCmsValue<TextValue>(`${listKey}.${id}.num`)
  const label = useCmsValue<TextValue>(`${listKey}.${id}.label`)
  return (
    <div className={s.item}>
      <img src={bullet} alt="" width={17.27} height={17.27} className={s.bullet} />
      <p className={s.text}>
        <span className={s.num}>{num?.value ?? base?.num ?? ''}</span>
        <span>{label?.value ?? base?.label ?? ''}</span>
      </p>
    </div>
  )
}

function Clone({ listKey, bullet }: { listKey: string; bullet: string }) {
  const v = useCmsValue<ListValue>(listKey)
  const byId = new Map(defaults.map((d) => [d.id, d]))
  const refs: ListItemRef[] = v?.items ?? defaults.map((d) => ({ id: d.id }))
  return (
    <div className={s.half} aria-hidden>
      {refs.map((r) => (
        <CloneItem key={r.id} listKey={listKey} id={r.id} base={byId.get(r.id) ?? byId.get(r.base ?? '')} bullet={bullet} />
      ))}
    </div>
  )
}

export function Ticker({ cmsKey = 'home.ticker', variant = 'green', overlapNext = true, pull = '0px' }: TickerProps) {
  const v = variants[variant]
  const listKey = `${cmsKey}.items`
  return (
    <section className={`${s.ticker} ${v.cls} ${overlapNext ? s.overlap : ''}`} style={{ ['--pull' as string]: pull }} aria-label="WePlanet in numbers">
      <div className={s.band}>
        <div className={s.track}>
          <List k={listKey} items={defaults} className={s.half}>
            {(item) => (
              <div className={s.item}>
                <img src={v.bullet} alt="" width={17.27} height={17.27} className={s.bullet} />
                <p className={s.text}>
                  <Text k={item.key('num')} className={s.num}>{item.d.num}</Text>
                  <Text k={item.key('label')}>{item.d.label}</Text>
                </p>
              </div>
            )}
          </List>
          <Clone listKey={listKey} bullet={v.bullet} />
        </div>
      </div>
    </section>
  )
}
