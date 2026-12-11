'use client'
import { Text, Img, CmsLink, List, keyScope } from '@cms/react'
import { ShaderEffect } from '@figma/expressive-components'
import {
  setup as duotoneSetup,
  render as duotoneRender,
  manifest as duotoneManifest,
} from '../../lib/custom-effects/CodeComponentId_3f7862ae18876d709a335fbfc31bccf8bb7e4408_571'
import { CtaPill } from '@/components/CtaPill'
import s from './Conversations.module.css'
import { conversationsDefaults, type ConversationsContent, type RGBA } from './defaults'

const HIGHLIGHT: RGBA = { r: 1, g: 0.949999988079071, b: 0.8500000238418579, a: 1 }
const duotone = (shadow: RGBA) => [
  {
    setup: duotoneSetup,
    render: duotoneRender,
    params: { contrast: 50, blendMix: 100, shadow, highlight: HIGHLIGHT, midpoint: 50 },
    manifest: duotoneManifest,
  },
]

export type ConversationsProps = {
  /** Key prefix in the CMS. Change it to place a second Conversations (e.g. "about.conversations"). */
  prefix?: string
  /** Override any in-code default for this placement. */
  defaults?: Partial<ConversationsContent>
}

export function Conversations({ prefix = 'home.conversations', defaults }: ConversationsProps) {
  const k = keyScope(prefix)
  const content = { ...conversationsDefaults, ...defaults }
  return (
    <section className={s.section}>
      <div className={`container ${s.inner}`}>
        <div className={s.intro}>
          <h2 className={`h2 ${s.title}`}>
            <Text k={k('titleA')}>{content.titleA}</Text>
            <Text k={k('titleB')} className={s.green}>{content.titleB}</Text>
          </h2>
          <Text k={k('intro')} as="p" className={s.lead}>
            {content.intro}
          </Text>
        </div>

        <div className={s.ctaWrap}>
          <CtaPill k={k('cta')} href={content.cta.href} arrowSrc="/assets/conversations/arrow-purple.svg" color="var(--deep-purple)">
            {content.cta.label}
          </CtaPill>
        </div>

        <List k={k('articles')} items={content.articles} className={s.list}>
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
                  href={d.href}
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
            <Img k={k('featured.image')} src={content.featured.image.src} alt={content.featured.image.alt} className={s.featuredImg} />
            <div className={s.featuredTint} />
          </div>
          <div className={s.featuredBody}>
            <div className={s.featuredText}>
              <Text k={k('featured.tag')} className={`${s.tag} ${s.featuredTag}`}>{content.featured.tag}</Text>
              <div className={s.featuredCopy}>
                <Text k={k('featured.title')} as="h3" className={s.featuredTitle}>{content.featured.title}</Text>
                <Text k={k('featured.excerpt')} as="p" className={s.featuredExcerpt}>
                  {content.featured.excerpt}
                </Text>
              </div>
            </div>
            <div className={s.featuredFoot}>
              <Text k={k('featured.meta')} as="p" className={s.featuredMeta}>{content.featured.meta}</Text>
              <CmsLink
                k={k('featured.link')}
                href={content.featured.href}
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
