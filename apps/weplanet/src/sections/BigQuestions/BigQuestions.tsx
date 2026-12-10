'use client'
import { Text, Img, CmsLink, List } from '@cms/react'
import { ShaderEffect } from '@figma/expressive-components'
import {
  setup as duotoneSetup,
  render as duotoneRender,
  manifest as duotoneManifest,
} from '../../lib/custom-effects/CodeComponentId_3f7862ae18876d709a335fbfc31bccf8bb7e4408_571'
import s from './BigQuestions.module.css'

type RGBA = { r: number; g: number; b: number; a: number }

const HIGHLIGHT: RGBA = { r: 0.9607843160629272, g: 0.9607843160629272, b: 0.9607843160629272, a: 1 }
const SHADOW_GREEN: RGBA = { r: 0.003921568859368563, g: 0.42352941632270813, b: 0.32549020648002625, a: 1 }
const SHADOW_DEEP_GREEN: RGBA = { r: 0, g: 0.20392157137393951, b: 0.1764705926179886, a: 1 }
const SHADOW_PURPLE: RGBA = { r: 0.250980406999588, g: 0.13333334028720856, b: 0.3803921639919281, a: 1 }

const duotone = (shadow: RGBA) => [
  {
    setup: duotoneSetup,
    render: duotoneRender,
    params: { contrast: 50, blendMix: 100, shadow, highlight: HIGHLIGHT, midpoint: 50 },
    manifest: duotoneManifest,
  },
]

type Card = {
  id: string
  tag: string
  title: string
  mission: string
  kind: string
  body: string
  cta: string
  img: string
  imgPos?: string
  /** duotone shadow colour; undefined = full-colour photo */
  shadow?: RGBA
  bg: string
  accent: string
  button: string
  buttonText: string
}

const BODY = 'Science-led conversations about the future of food. We believe modern humanity and nature.'

const cards: Card[] = [
  { id: 'krilling', tag: '#StopTheKrilling', title: 'Stop the Krilling', mission: 'Stop at 2°', kind: 'Live', body: BODY, cta: 'Read more', img: '/assets/questions/krill.png', imgPos: '0% 50%', shadow: SHADOW_GREEN, bg: '#00342d', accent: '#73e491', button: '#016c53', buttonText: '#fffcf5' },
  { id: 'genes', tag: '#GiveGenesAChance', title: 'Give Genes a Chance', mission: 'Energy abundance', kind: 'Petition', body: BODY, cta: 'Read more', img: '/assets/questions/genes.png', shadow: SHADOW_PURPLE, bg: '#1d023c', accent: '#b18dff', button: '#b18dff', buttonText: '#fffcf5' },
  { id: 'waste', tag: '#WhatAWaste', title: 'What a Waste', mission: 'Petition', kind: 'Open letter', body: BODY, cta: 'Read more', img: '/assets/questions/waste.png', bg: '#260d17', accent: '#e05a4e', button: '#e05a4e', buttonText: '#fffcf5' },
  { id: 'dontstop', tag: '#Don’tStopMeNnow', title: 'Don’t Stop Me now', mission: 'Energy Abundance', kind: 'Event', body: BODY, cta: 'Read more', img: '/assets/questions/dontstop.png', shadow: SHADOW_PURPLE, bg: '#351a50', accent: '#b18dff', button: '#b18dff', buttonText: '#fffcf5' },
  { id: 'rebootfood', tag: '#Reboot Food', title: 'Reboot Food', mission: 'Reboot Food', kind: 'Open letter', body: BODY, cta: 'Read more', img: '/assets/questions/food.png', shadow: SHADOW_DEEP_GREEN, bg: '#002815', accent: '#73e491', button: '#016c53', buttonText: '#fffcf5' },
]

export function BigQuestions() {
  return (
    <section className={s.section}>
      <div className={`container ${s.inner}`}>
        <h2 className={`h1 ${s.title}`}>
          <Text k="home.questions.titleA" className={s.line}>Big questions.</Text>
          <Text k="home.questions.titleB" className={`${s.line} ${s.accent}`}>Collective action.</Text>
        </h2>

        <div className={s.grid}>
          <List k="home.questions.cards" items={cards} className={s.cards}>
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
                    <CmsLink k={item.key('link')} href="#" className={s.readMore}>{d.cta}</CmsLink>
                  </div>
                </article>
              )
            }}
          </List>

          <aside className={s.find}>
            <div className={s.findTop}>
              <div className={s.findHead}>
                <div className={s.findEyebrowRow}>
                  <Text k="home.questions.find.eyebrow" as="p" className={s.findEyebrow}>More ways to take part</Text>
                  <img src="/assets/questions/line-light.svg" alt="" width={368} height={1} className={s.rule} />
                </div>
                <Text k="home.questions.find.title" as="h3" className={s.findTitle}>Find a campaign that matters to you.</Text>
              </div>
              <Text k="home.questions.find.body" as="p" className={s.findBody}>Browse campaigns, petition and events across our network.</Text>
            </div>
            <CmsLink k="home.questions.find.cta" href="#" className={s.findCta}>View all campaigns</CmsLink>
          </aside>
        </div>
      </div>
    </section>
  )
}
