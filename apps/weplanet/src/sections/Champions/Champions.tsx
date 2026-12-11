'use client'
import { Text, Img, CmsLink, List, keyScope } from '@cms/react'
import { ShaderEffect } from '@figma/expressive-components'
import { CtaPill } from '@/components/CtaPill'
import { setup as duotoneSetup, render as duotoneRender, manifest as duotoneManifest } from '../../lib/custom-effects/CodeComponentId_3f7862ae18876d709a335fbfc31bccf8bb7e4408_571'
import s from './Champions.module.css'
import { championsDefaults, type ChampionsContent } from './defaults'

type Rgba = { r: number; g: number; b: number; a: number }
const HIGHLIGHT: Rgba = { r: 1, g: 0.949999988079071, b: 0.8500000238418579, a: 1 }
const SHADOW_PURPLE: Rgba = { r: 0.250980406999588, g: 0.13333334028720856, b: 0.3803921639919281, a: 1 }
const SHADOW_DEEP: Rgba = { r: 0.1414203941822052, g: 0.051031943410634995, b: 0.26361554861068726, a: 1 }
const SHADOWS: Record<ChampionsContent['cards'][number]['tone'], Rgba> = { purple: SHADOW_PURPLE, deep: SHADOW_DEEP }

const duotone = (shadow: Rgba) => [
  { setup: duotoneSetup, render: duotoneRender, params: { contrast: 50, blendMix: 100, shadow, highlight: HIGHLIGHT, midpoint: 50 }, manifest: duotoneManifest },
]

export type ChampionsProps = {
  /** Key prefix in the CMS. */
  prefix?: string
  /** Override any in-code default for this placement. */
  defaults?: Partial<ChampionsContent>
}

export function Champions({ prefix = 'home.champions', defaults }: ChampionsProps) {
  const k = keyScope(prefix)
  const d = { ...championsDefaults, ...defaults }
  return (
    <section className={s.section}>
      <div className={s.bg} aria-hidden>
        <img src="/assets/champions/circles-big.svg" alt="" className={s.circlesBig} />
        <img src="/assets/champions/circles-small.svg" alt="" className={s.circlesSmall} />
      </div>

      <div className={`container ${s.grid}`}>
        <h2 className={`h1 ${s.title}`}>
          <Text k={k('titleA')}>{d.titleA}</Text>
          <Text k={k('titleB')} className={s.purple}>{d.titleB}</Text>
        </h2>
        <Text k={k('lead')} as="p" className={`text-lg ${s.lead}`}>
          {d.lead}
        </Text>
        <Text k={k('body')} as="p" className={`text-lg ${s.body}`}>
          {d.body}
        </Text>
        <div className={s.cta}>
          <CtaPill k={k('cta')} href={d.cta.href} arrowSrc="/assets/champions/arrow-ink.svg" color="var(--deep-purple)" textColor="var(--cream)">
            {d.cta.label}
          </CtaPill>
        </div>

        <List k={k('cards')} items={d.cards} className={s.cards}>
          {(item) => (
            <article className={s.cardWrap}>
              <ShaderEffect className={s.shader} shaders={duotone(SHADOWS[item.d.tone] ?? SHADOW_PURPLE)}>
                <div className={s.card}>
                  <Img k={item.key('image')} src={item.d.img} mobileSrc={item.d.mobileImg} alt={item.d.title} className={s.photo} />
                  {item.d.lighten && <div className={s.lighten} />}
                  <div className={s.multiply} />
                  <div className={s.shade} />
                  <div className={s.caption}>
                    <Text k={item.key('title')} as="h3" className={s.capTitle}>{item.d.title}</Text>
                    <Text k={item.key('meta')} as="p" className={s.capMeta}>{item.d.meta}</Text>
                  </div>
                </div>
              </ShaderEffect>
              <CmsLink
                k={item.key('link')}
                href={item.d.href}
                className={s.play}
                aria-label={`Play: ${item.d.title}`}
                before={<img src="/assets/champions/play.svg" alt="" width={52} height={52} />}
              />
            </article>
          )}
        </List>
      </div>
    </section>
  )
}
