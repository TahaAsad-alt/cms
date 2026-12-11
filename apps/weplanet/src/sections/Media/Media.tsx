'use client'
import { Img, List, Text, keyScope } from '@cms/react'
import s from './Media.module.css'
import { mediaDefaults, type MediaContent } from './defaults'

export type MediaProps = {
  /** Key prefix in the CMS. Change it to place a second Media section. */
  prefix?: string
  /** Override any in-code default for this placement. */
  defaults?: Partial<MediaContent>
}

export function Media({ prefix = 'home.media', defaults }: MediaProps) {
  const k = keyScope(prefix)
  const d = { ...mediaDefaults, ...defaults }
  return (
    <section className={s.section}>
      <div className={s.inner}>
        <div className={s.headingRow}>
          <h2 className={`h1 ${s.title}`}>
            <Text k={k('titleA')} className={s.line}>{d.titleA}</Text>
            <Text k={k('titleB')} className={s.line}>{d.titleB}</Text>
          </h2>
          <Text k={k('body')} as="p" className={`text-md ${s.body}`}>
            {d.body}
          </Text>
        </div>
      </div>

      <div className={s.strip}>
        <List k={k('logos')} items={d.logos} className={s.track}>
          {(item) => (
            <a href={item.d.href} className={`${s.cell} ${item.d.quote ? '' : s.cellPlain}`} aria-label={item.d.name}>
              <span className={s.logo} style={{ width: item.d.w, height: item.d.h }}>
                <Img
                  k={item.key('logo')}
                  src={item.d.img}
                  alt={item.d.name}
                  className={item.d.crop ? s.logoCrop : s.logoContain}
                  style={item.d.crop}
                />
              </span>
              {item.d.quote ? <Text k={item.key('quote')} as="span" className={s.quote}>{item.d.quote}</Text> : null}
            </a>
          )}
        </List>
      </div>
    </section>
  )
}
