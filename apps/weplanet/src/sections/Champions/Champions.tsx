'use client'
import { Text, Img, CmsLink, List } from '@cms/react'
import { ShaderEffect } from '@figma/expressive-components'
import { CtaPill } from '@/components/CtaPill'
import { setup as duotoneSetup, render as duotoneRender, manifest as duotoneManifest } from '../../lib/custom-effects/CodeComponentId_3f7862ae18876d709a335fbfc31bccf8bb7e4408_571'
import s from './Champions.module.css'

type Rgba = { r: number; g: number; b: number; a: number }
const HIGHLIGHT: Rgba = { r: 1, g: 0.949999988079071, b: 0.8500000238418579, a: 1 }
const SHADOW_PURPLE: Rgba = { r: 0.250980406999588, g: 0.13333334028720856, b: 0.3803921639919281, a: 1 }
const SHADOW_DEEP: Rgba = { r: 0.1414203941822052, g: 0.051031943410634995, b: 0.26361554861068726, a: 1 }

const duotone = (shadow: Rgba) => [
  { setup: duotoneSetup, render: duotoneRender, params: { contrast: 50, blendMix: 100, shadow, highlight: HIGHLIGHT, midpoint: 50 }, manifest: duotoneManifest },
]

type Card = { id: string; title: string; meta: string; img: string; mobileImg?: string; shadow: Rgba; lighten: boolean }

const cards: Card[] = [
  { id: 'genes', title: 'Give Genes a Chance', meta: 'Case file · Open letter, 37 Nobel laureates', img: '/assets/champions/card-genes.png', shadow: SHADOW_PURPLE, lighten: true },
  { id: 'dontstop', title: 'Don’t Stop Me Now', meta: 'Case file · Belgium', img: '/assets/champions/card-dontstop.png', mobileImg: '/assets/champions/card-dontstop-mobile.png', shadow: SHADOW_PURPLE, lighten: true },
  { id: 'burgers', title: 'Save Our Burgers', meta: 'Case file', img: '/assets/champions/card-burgers.png', shadow: SHADOW_DEEP, lighten: false },
]

export function Champions() {
  return (
    <section className={s.section}>
      <div className={s.bg} aria-hidden>
        <img src="/assets/champions/circles-big.svg" alt="" className={s.circlesBig} />
        <img src="/assets/champions/circles-small.svg" alt="" className={s.circlesSmall} />
      </div>

      <div className={`container ${s.grid}`}>
        <h2 className={`h1 ${s.title}`}>
          <Text k="home.champions.titleA">Science needs </Text>
          <Text k="home.champions.titleB" className={s.purple}>champions</Text>
        </h2>
        <Text k="home.champions.lead" as="p" className={`text-lg ${s.lead}`}>
          Science, technology, and modern progress need advocates. When a technology loses its social license, its potential to benefit humanity remains locked away. Our mission is to combat misinformation and defend and champion the solutions and science we need to scale up, whether it&apos;s in climate, food or ecology.
        </Text>
        <Text k="home.champions.body" as="p" className={`text-lg ${s.body}`}>
          We are committed to fighting both doomerism that paralyzes action and denial that rejects the urgency of the planet&apos;s ecological crisis.
        </Text>
        <div className={s.cta}>
          <CtaPill k="home.champions.cta" href="#" arrowSrc="/assets/champions/arrow-ink.svg" color="var(--deep-purple)" textColor="var(--cream)">
            Meet the people
          </CtaPill>
        </div>

        <List k="home.champions.cards" items={cards} className={s.cards}>
          {(item) => (
            <article className={s.cardWrap}>
              <ShaderEffect className={s.shader} shaders={duotone(item.d.shadow)}>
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
                href="#"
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
