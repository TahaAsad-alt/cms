'use client'
import { CmsLink, Img, List, Text } from '@cms/react'
import { ShaderEffect } from '@figma/expressive-components'
import { CtaPill } from '@/components/CtaPill'
import {
  setup as duotoneSetup,
  render as duotoneRender,
  manifest as duotoneManifest,
} from '../../lib/custom-effects/CodeComponentId_3f7862ae18876d709a335fbfc31bccf8bb7e4408_571'
import s from './Join.module.css'

const A = '/assets/join'

const crowdShaders = [
  {
    setup: duotoneSetup,
    render: duotoneRender,
    params: {
      contrast: 50,
      blendMix: 100,
      shadow: { r: 0.250980406999588, g: 0.13333334028720856, b: 0.3803921639919281, a: 1 },
      highlight: { r: 1, g: 0.9882352948188782, b: 0.9607843160629272, a: 1 },
      midpoint: 50,
    },
    manifest: duotoneManifest,
  },
]

const links = [
  { id: 'partner', label: 'Partner with us' },
  { id: 'chapter', label: 'Find a chapter' },
  { id: 'newsletter', label: 'Get the newsletter' },
]

export function Join() {
  return (
    <section className={s.section}>
      <div className={s.inner}>
        <h2 className={`h1 ${s.title}`}>
          <Text k="home.join.titleA" className={s.t1}>Want to support us? </Text>
          <Text k="home.join.titleB" className={s.t2}>Become an advocate? </Text>
          <Text k="home.join.titleC" className={s.t3}>Have questions for us? </Text>
        </h2>
        <div className={s.actions}>
          <div className={s.ctas}>
            <CtaPill k="home.join.ctaJoin" href="#" color="var(--coral)" arrowSrc={`${A}/arrow-coral.svg`}>Join the movement</CtaPill>
            <CtaPill k="home.join.ctaDonate" href="#" color="var(--cream)" textColor="var(--deep-purple)" arrowSrc={`${A}/arrow-cream.svg`}>Donate</CtaPill>
          </div>
          <List k="home.join.links" items={links} className={s.links}>
            {(item) => (
              <CmsLink k={item.key('link')} href="#" className={s.link}>{item.d.label}</CmsLink>
            )}
          </List>
        </div>
      </div>

      <div className={s.crowd}>
        <ShaderEffect className={s.shader} shaders={crowdShaders}>
          <div className={s.crowdInner}>
            <Img k="home.join.crowd" src={`${A}/crowd.png`} alt="WePlanet supporters holding campaign signs" className={s.crowdImg} />
          </div>
        </ShaderEffect>
      </div>
    </section>
  )
}
