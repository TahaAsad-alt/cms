'use client'
import { Img, Text, keyScope } from '@cms/react'
import { useState } from 'react'
import { CtaPill } from '@/components/CtaPill'
import s from './Vision.module.css'
import { visionDefaults, type VisionContent } from './defaults'

const A = '/assets/vision'

export type VisionProps = {
  /** Key prefix in the CMS. Change it to place a second Vision section. */
  prefix?: string
  /** Override any in-code default for this placement. */
  defaults?: Partial<VisionContent>
}

export function Vision({ prefix = 'home.vision', defaults }: VisionProps) {
  const k = keyScope(prefix)
  const d = { ...visionDefaults, ...defaults }
  const [playing, setPlaying] = useState(false)

  return (
    <section className={s.section}>
      <div className={s.inner}>
        <h2 className={`h1 ${s.title}`}>
          <Text k={k('titleA')}>{d.titleA}</Text>
          <Text k={k('titleB')} className={s.green}>{d.titleB}</Text>
        </h2>

        <div className={`${s.pillar} ${s.liberate}`}>
          <Text k={k('pillar1Title')} as="h3" className={`h4 ${s.pillarTitle}`}>{d.pillar1Title}</Text>
          <Text k={k('pillar1Body')} as="p" className={`text-md ${s.pillarBody}`}>
            {d.pillar1Body}
          </Text>
        </div>

        <div className={`${s.pillar} ${s.elevate}`}>
          <Text k={k('pillar2Title')} as="h3" className={`h4 ${s.pillarTitle}`}>{d.pillar2Title}</Text>
          <Text k={k('pillar2Body')} as="p" className={`text-md ${s.pillarBody}`}>
            {d.pillar2Body}
          </Text>
        </div>

        <figure className={`${s.figure} ${playing ? s.playing : ''}`}>
          <div className={s.photo}>
            <Img k={k('photo')} src={d.photo.src} alt={d.photo.alt} />
          </div>
          <span className={s.tint} aria-hidden />
          <span className={s.corner} aria-hidden>
            <img src={`${A}/corner.svg`} alt="" width={63} height={63} />
          </span>
          <button type="button" className={s.play} aria-label={playing ? 'Pause video' : 'Play video'} aria-pressed={playing} onClick={() => setPlaying((p) => !p)}>
            <img src={`${A}/play.svg`} alt="" width={61} height={61} />
          </button>
        </figure>

        <div className={s.cta}>
          <CtaPill k={k('cta')} href={d.cta.href} color="var(--cream)" textColor="var(--dark-green)" arrowSrc={d.cta.arrowSrc}>{d.cta.label}</CtaPill>
        </div>
      </div>
    </section>
  )
}
