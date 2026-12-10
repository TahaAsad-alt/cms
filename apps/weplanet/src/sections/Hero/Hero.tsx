'use client'
import { Text, RichText, Img, CmsLink } from '@cms/react'
import { ShaderEffect } from '@figma/expressive-components'
import { CtaPill } from '@/components/CtaPill'
import { setup as duotoneSetup, render as duotoneRender, manifest as duotoneManifest } from '../../lib/custom-effects/CodeComponentId_3f7862ae18876d709a335fbfc31bccf8bb7e4408_571'
import s from './Hero.module.css'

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

export function Hero() {
  return (
    <section className={s.hero}>
      <div className={s.bg} aria-hidden>
        <Img k="home.hero.background" src="/assets/hero/hero-bg.png" mobileSrc="/assets/hero/hero-bg-mobile.png" alt="" className={s.bgImg} />
        <div className={s.bgShade} />
      </div>

      <div className={`container ${s.inner}`}>
        <div className={s.copy}>
          <h1 className={`h1 ${s.title}`}>
            <Text k="home.hero.titleA">Defending the science we need </Text>
            <Text k="home.hero.titleB" className={s.green}>to save our planet</Text>
          </h1>
          <RichText
            k="home.hero.body"
            className={`text-lg ${s.body}`}
            html="<p>WePlanet is a global network of citizens and scientists championing abundant energy, rewilding, new food technologies, and pragmatic, data-driven environmentalism.</p><p>We believe modern humanity and nature can flourish together.</p>"
          />
          <div className={s.ctas}>
            <CtaPill k="home.hero.cta" href="#">Join the movement</CtaPill>
          </div>
        </div>

        <div className={s.film}>
          <div className={s.filmFx}>
            <ShaderEffect className={s.shader} shaders={filmShaders}>
              <div className={s.card}>
                <Img k="home.hero.filmThumb" src="/assets/hero/film-thumb.png" alt="WePlanet in 90 seconds" className={s.thumb} />
                <div className={s.cardShade} />
                <div className={s.caption}>
                  <Text k="home.hero.filmTitle" as="p" className={s.capTitle}>WePlanet in 90 seconds</Text>
                  <Text k="home.hero.filmMeta" as="p" className={s.capMeta}>Watch the film · 1:30</Text>
                </div>
              </div>
            </ShaderEffect>
          </div>
          <CmsLink
            k="home.hero.filmLink"
            href="#"
            className={s.play}
            aria-label="Play the film"
            before={<img src="/assets/ui/play.svg" alt="" width={87.57} height={87.57} />}
          />
        </div>
      </div>
    </section>
  )
}
