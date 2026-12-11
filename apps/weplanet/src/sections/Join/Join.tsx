'use client'
import { CmsLink, Img, List, Text, keyScope } from '@cms/react'
import { ShaderEffect } from '@figma/expressive-components'
import { CtaPill } from '@/components/CtaPill'
import {
  setup as duotoneSetup,
  render as duotoneRender,
  manifest as duotoneManifest,
} from '../../lib/custom-effects/CodeComponentId_3f7862ae18876d709a335fbfc31bccf8bb7e4408_571'
import s from './Join.module.css'
import { joinDefaults, type JoinContent } from './defaults'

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

export type JoinProps = {
  /** Key prefix in the CMS. Change it to place a second Join section. */
  prefix?: string
  /** Override any in-code default for this placement. */
  defaults?: Partial<JoinContent>
}

export function Join({ prefix = 'home.join', defaults }: JoinProps) {
  const k = keyScope(prefix)
  const d = { ...joinDefaults, ...defaults }
  return (
    <section className={s.section}>
      <div className={s.inner}>
        <h2 className={`h1 ${s.title}`}>
          <Text k={k('titleA')} className={s.t1}>{d.titleA}</Text>
          <Text k={k('titleB')} className={s.t2}>{d.titleB}</Text>
          <Text k={k('titleC')} className={s.t3}>{d.titleC}</Text>
        </h2>
        <div className={s.actions}>
          <div className={s.ctas}>
            <CtaPill k={k('ctaJoin')} href={d.ctaJoin.href} color="var(--coral)" arrowSrc={d.ctaJoin.arrowSrc}>{d.ctaJoin.label}</CtaPill>
            <CtaPill k={k('ctaDonate')} href={d.ctaDonate.href} color="var(--cream)" textColor="var(--deep-purple)" arrowSrc={d.ctaDonate.arrowSrc}>{d.ctaDonate.label}</CtaPill>
          </div>
          <List k={k('links')} items={d.links} className={s.links}>
            {(item) => (
              <CmsLink k={item.key('link')} href={item.d.href} className={s.link}>{item.d.label}</CmsLink>
            )}
          </List>
        </div>
      </div>

      <div className={s.crowd}>
        <ShaderEffect className={s.shader} shaders={crowdShaders}>
          <div className={s.crowdInner}>
            <Img k={k('crowd')} src={d.crowd.src} alt={d.crowd.alt} className={s.crowdImg} />
          </div>
        </ShaderEffect>
      </div>
    </section>
  )
}
