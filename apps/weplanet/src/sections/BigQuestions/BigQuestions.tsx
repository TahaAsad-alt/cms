'use client'
import { Text, Img, CmsLink, List, keyScope } from '@cms/react'
import { ShaderEffect } from '@figma/expressive-components'
import {
  setup as duotoneSetup,
  render as duotoneRender,
  manifest as duotoneManifest,
} from '../../lib/custom-effects/CodeComponentId_3f7862ae18876d709a335fbfc31bccf8bb7e4408_571'
import s from './BigQuestions.module.css'
import { bigQuestionsDefaults, type BigQuestionsContent, type RGBA } from './defaults'

const HIGHLIGHT: RGBA = { r: 0.9607843160629272, g: 0.9607843160629272, b: 0.9607843160629272, a: 1 }
const duotone = (shadow: RGBA) => [
  {
    setup: duotoneSetup,
    render: duotoneRender,
    params: { contrast: 50, blendMix: 100, shadow, highlight: HIGHLIGHT, midpoint: 50 },
    manifest: duotoneManifest,
  },
]

export type BigQuestionsProps = {
  /** Key prefix in the CMS. Change it to place a second BigQuestions (e.g. "about.questions"). */
  prefix?: string
  /** Override any in-code default for this placement. */
  defaults?: Partial<BigQuestionsContent>
}

export function BigQuestions({ prefix = 'home.questions', defaults }: BigQuestionsProps) {
  const k = keyScope(prefix)
  const content = { ...bigQuestionsDefaults, ...defaults }
  return (
    <section className={s.section}>
      <div className={`container ${s.inner}`}>
        <h2 className={`h1 ${s.title}`}>
          <Text k={k('titleA')} className={s.line}>{content.titleA}</Text>
          <Text k={k('titleB')} className={`${s.line} ${s.accent}`}>{content.titleB}</Text>
        </h2>

        <div className={s.grid}>
          <List k={k('cards')} items={content.cards} className={s.cards}>
            {(item) => {
              const d = item.d
              const photo = (
                <div className={s.photo}>
                  <Img k={item.key('image')} src={d.img} alt="" className={s.photoImg} style={d.imgPos ? { objectPosition: d.imgPos } : undefined} />
                </div>
              )
              return (
                <article
                  className={s.card}
                  style={{ ['--card-bg' as string]: d.bg, ['--accent' as string]: d.accent, ['--btn' as string]: d.button, ['--btn-text' as string]: d.buttonText }}
                >
                  <div className={s.cardHead}>
                    <div className={s.tagRow}>
                      <Text k={item.key('tag')} as="p" className={s.tag}>{d.tag}</Text>
                      <img src="/assets/questions/line.svg" alt="" width={368} height={1} className={s.rule} />
                    </div>
                    <div className={s.titleGroup}>
                      <Text k={item.key('title')} as="h3" className={s.cardTitle}>{d.title}</Text>
                      <p className={s.meta}>
                        <Text k={item.key('mission')}>{d.mission}</Text>
                        <span aria-hidden className={s.dash}>-</span>
                        <Text k={item.key('kind')}>{d.kind}</Text>
                      </p>
                    </div>
                  </div>
                  <div className={s.slot}>
                    {d.shadow ? (
                      <ShaderEffect className={s.shader} shaders={duotone(d.shadow)}>
                        {photo}
                      </ShaderEffect>
                    ) : (
                      photo
                    )}
                  </div>
                  <div className={s.cardFoot}>
                    <Text k={item.key('body')} as="p" className={s.body}>{d.body}</Text>
                    <CmsLink k={item.key('link')} href={d.href} className={s.readMore}>{d.cta}</CmsLink>
                  </div>
                </article>
              )
            }}
          </List>

          <aside className={s.find}>
            <div className={s.findTop}>
              <div className={s.findHead}>
                <div className={s.findEyebrowRow}>
                  <Text k={k('find.eyebrow')} as="p" className={s.findEyebrow}>{content.find.eyebrow}</Text>
                  <img src="/assets/questions/line-light.svg" alt="" width={368} height={1} className={s.rule} />
                </div>
                <Text k={k('find.title')} as="h3" className={s.findTitle}>{content.find.title}</Text>
              </div>
              <Text k={k('find.body')} as="p" className={s.findBody}>{content.find.body}</Text>
            </div>
            <CmsLink k={k('find.cta')} href={content.find.cta.href} className={s.findCta}>{content.find.cta.label}</CmsLink>
          </aside>
        </div>
      </div>
    </section>
  )
}
