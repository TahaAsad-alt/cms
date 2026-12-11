'use client'
import { Text, RichText, Img, CmsLink, keyScope } from '@cms/react'
import { ShaderEffect } from '@figma/expressive-components'
import { CtaPill } from '@/components/CtaPill'
import { setup as duotoneSetup, render as duotoneRender, manifest as duotoneManifest } from '../../lib/custom-effects/CodeComponentId_3f7862ae18876d709a335fbfc31bccf8bb7e4408_571'
import s from './Hero.module.css'
import { heroDefaults, type HeroContent } from './defaults'

const filmShaders = [
  {
    setup: duotoneSetup,
    render: duotoneRender,
    params: {
      contrast: 50,
      blendMix: 100,
      shadow: { r: 0.1764705926179886, g: 0.10588235408067703, b: 0.25882354378700256, a: 1 },
      highlight: { r: 1, g: 0.9882352948188782, b: 0.9607843160629272, a: 0.7200000286102295 },
      midpoint: 50,
    },
    manifest: duotoneManifest,
  },
]

export type HeroProps = {
  /** Key prefix in the CMS. Change it to place a second Hero (e.g. "about.hero"). */
  prefix?: string
  /** Override any in-code default for this placement. */
  defaults?: Partial<HeroContent>
}

export function Hero({ prefix = 'home.hero', defaults }: HeroProps) {
  const k = keyScope(prefix)
  const d = { ...heroDefaults, ...defaults }
  return (
    <section className={s.hero}>
      <div className={s.bg} aria-hidden>
        <Img k={k('background')} src={d.background.src} mobileSrc={d.background.mobileSrc} alt={d.background.alt} className={s.bgImg} />
        <div className={s.bgShade} />
      </div>

      <div className={`container ${s.inner}`}>
        <div className={s.copy}>
          <h1 className={`h1 ${s.title}`}>
            <Text k={k('titleA')}>{d.titleA}</Text>
            <Text k={k('titleB')} className={s.green}>{d.titleB}</Text>
          </h1>
          <RichText
            k={k('body')}
            className={`text-lg ${s.body}`}
            html={d.body}
          />
          <div className={s.ctas}>
            <CtaPill k={k('cta')} href={d.cta.href}>{d.cta.label}</CtaPill>
          </div>
        </div>

        <div className={s.film}>
          <div className={s.filmFx}>
            <ShaderEffect className={s.shader} shaders={filmShaders}>
              <div className={s.card}>
                <Img k={k('filmThumb')} src={d.film.thumb} alt={d.film.title} className={s.thumb} />
                <div className={s.cardShade} />
                <div className={s.caption}>
                  <Text k={k('filmTitle')} as="p" className={s.capTitle}>{d.film.title}</Text>
                  <Text k={k('filmMeta')} as="p" className={s.capMeta}>{d.film.meta}</Text>
                </div>
              </div>
            </ShaderEffect>
          </div>
          <CmsLink
            k={k('filmLink')}
            href={d.film.href}
            className={s.play}
            aria-label="Play the film"
            before={<img src="/assets/ui/play.svg" alt="" width={87.57} height={87.57} />}
          />
        </div>
      </div>
    </section>
  )
}
