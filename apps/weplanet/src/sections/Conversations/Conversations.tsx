'use client'
import { Text, Img, CmsLink, List } from '@cms/react'
import { ShaderEffect } from '@figma/expressive-components'
import {
  setup as duotoneSetup,
  render as duotoneRender,
  manifest as duotoneManifest,
} from '../../lib/custom-effects/CodeComponentId_3f7862ae18876d709a335fbfc31bccf8bb7e4408_571'
import { CtaPill } from '@/components/CtaPill'
import s from './Conversations.module.css'

type RGBA = { r: number; g: number; b: number; a: number }
const HIGHLIGHT: RGBA = { r: 1, g: 0.949999988079071, b: 0.8500000238418579, a: 1 }
const duotone = (shadow: RGBA) => [
  {
    setup: duotoneSetup,
    render: duotoneRender,
    params: { contrast: 50, blendMix: 100, shadow, highlight: HIGHLIGHT, midpoint: 50 },
    manifest: duotoneManifest,
  },
]

type TagStyle = 'food' | 'energy' | 'climate'

type Article = {
  id: string
  tag: string
  tagStyle: TagStyle
  title: string
  meta: string
  thumb: string
  shadow?: RGBA
  /** colour overlays on the thumbnail */
  tint?: 'green' | 'warm'
}

const articles: Article[] = [
  { id: 'genomic', tag: 'Reboot Food', tagStyle: 'food', title: 'New genomic techniques and gene editing', meta: 'Blog · 8 min read', thumb: '/assets/conversations/thumb-1.png', shadow: { r: 0, g: 0.20392157137393951, b: 0.1764705926179886, a: 1 }, tint: 'green' },
  { id: 'taxonomy', tag: 'Energy Abundance', tagStyle: 'energy', title: 'Nuclear energy and the EU taxonomy', meta: 'Press · 4 min read', thumb: '/assets/conversations/thumb-2.png', shadow: { r: 0.250980406999588, g: 0.13333334028720856, b: 0.3803921639919281, a: 1 } },
  { id: 'cooking', tag: 'Stop at 2°', tagStyle: 'climate', title: 'Just Stop Cooking: the case for clean cooking', meta: 'Report · 6 min read', thumb: '/assets/conversations/thumb-3.png', tint: 'warm' },
  { id: 'genomic-2', tag: 'Reboot Food', tagStyle: 'food', title: 'New genomic techniques and gene editing', meta: 'Blog · 6 min read', thumb: '/assets/conversations/thumb-4.png', shadow: { r: 0.42352941632270813, g: 0.35686275362968445, b: 0.6039215922355652, a: 1 }, tint: 'green' },
]

export function Conversations() {
  return (
    <section className={s.section}>
      <div className={`container ${s.inner}`}>
        <div className={s.intro}>
          <h2 className={`h2 ${s.title}`}>
            <Text k="home.conversations.titleA">The conversations </Text>
            <Text k="home.conversations.titleB" className={s.green}>the green movement isn&apos;t having</Text>
          </h2>
          <Text k="home.conversations.intro" as="p" className={s.lead}>
            Position papers, reports, press and podcasts. The science behind every campaign, in plain language.
          </Text>
        </div>

        <div className={s.ctaWrap}>
          <CtaPill k="home.conversations.cta" href="#" arrowSrc="/assets/conversations/arrow-purple.svg" color="var(--deep-purple)">
            Explore the library
          </CtaPill>
        </div>

        <List k="home.conversations.articles" items={articles} className={s.list}>
          {(item) => {
            const d = item.d
            const thumb = (
              <div className={s.thumb}>
                <Img k={item.key('thumb')} src={d.thumb} alt="" className={s.thumbImg} />
                {d.tint === 'green' && <div className={s.tintGreen} />}
                {d.tint === 'warm' && (
                  <>
                    <div className={s.tintWarmA} />
                    <div className={s.tintWarmB} />
                  </>
                )}
              </div>
            )
            return (
              <article className={s.row}>
                <div className={s.thumbSlot}>
                  {d.shadow ? <ShaderEffect className={s.shader} shaders={duotone(d.shadow)}>{thumb}</ShaderEffect> : thumb}
                </div>
                <div className={s.rowText}>
                  <Text k={item.key('tag')} className={`${s.tag} ${s[d.tagStyle]}`}>{d.tag}</Text>
                  <Text k={item.key('title')} as="h3" className={s.rowTitle}>{d.title}</Text>
                  <Text k={item.key('meta')} as="p" className={s.meta}>{d.meta}</Text>
                </div>
                <CmsLink
                  k={item.key('link')}
                  href="#"
                  className={s.rowLink}
                  aria-label={d.title}
                  before={<img src="/assets/conversations/row-arrow.svg" alt="" width={52} height={52} />}
                />
              </article>
            )
          }}
        </List>

        <article className={s.featured}>
          <div className={s.featuredMedia}>
            <Img k="home.conversations.featured.image" src="/assets/conversations/featured.png" alt="Students raising their hands in a classroom" className={s.featuredImg} />
            <div className={s.featuredTint} />
          </div>
          <div className={s.featuredBody}>
            <div className={s.featuredText}>
              <Text k="home.conversations.featured.tag" className={`${s.tag} ${s.featuredTag}`}>Reboot Food</Text>
              <div className={s.featuredCopy}>
                <Text k="home.conversations.featured.title" as="h3" className={s.featuredTitle}>Reprehenderit in voluptae velit esse cillum dolore nulla pariatur.</Text>
                <Text k="home.conversations.featured.excerpt" as="p" className={s.featuredExcerpt}>
                  Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
                </Text>
              </div>
            </div>
            <div className={s.featuredFoot}>
              <Text k="home.conversations.featured.meta" as="p" className={s.featuredMeta}>Report · 6 min read</Text>
              <CmsLink
                k="home.conversations.featured.link"
                href="#"
                className={s.featuredLink}
                aria-label="Read the featured article"
                before={
                  <>
                    <img src="/assets/conversations/featured-arrow.svg" alt="" width={40} height={40} className={s.arrowDesktop} />
                    <img src="/assets/conversations/featured-arrow-mobile.svg" alt="" width={40} height={40} className={s.arrowMobile} />
                  </>
                }
              />
            </div>
          </div>
        </article>
      </div>
    </section>
  )
}
