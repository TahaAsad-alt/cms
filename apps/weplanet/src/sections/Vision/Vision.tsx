'use client'
import { Img, Text } from '@cms/react'
import { useState } from 'react'
import { CtaPill } from '@/components/CtaPill'
import s from './Vision.module.css'

const A = '/assets/vision'

export function Vision() {
  const [playing, setPlaying] = useState(false)

  return (
    <section className={s.section}>
      <div className={s.inner}>
        <h2 className={`h1 ${s.title}`}>
          <Text k="home.vision.titleA">Our </Text>
          <Text k="home.vision.titleB" className={s.green}>Vision</Text>
        </h2>

        <div className={`${s.pillar} ${s.liberate}`}>
          <Text k="home.vision.pillar1Title" as="h3" className={`h4 ${s.pillarTitle}`}>Liberate Nature</Text>
          <Text k="home.vision.pillar1Body" as="p" className={`text-md ${s.pillarBody}`}>
            Abundant clean energy, modern agriculture and the fight against global poverty lay the foundations for giving land back to nature.
          </Text>
        </div>

        <div className={`${s.pillar} ${s.elevate}`}>
          <Text k="home.vision.pillar2Title" as="h3" className={`h4 ${s.pillarTitle}`}>Elevate Humanity</Text>
          <Text k="home.vision.pillar2Body" as="p" className={`text-md ${s.pillarBody}`}>
            Prosperity for 10 billion people, and more room for nature. We can have both, with science and innovation.
          </Text>
        </div>

        <figure className={`${s.figure} ${playing ? s.playing : ''}`}>
          <div className={s.photo}>
            <Img k="home.vision.photo" src={`${A}/figure.png`} alt="WePlanet speakers on stage" />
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
          <CtaPill k="home.vision.cta" href="#" color="var(--cream)" textColor="var(--dark-green)" arrowSrc={`${A}/arrow-cream.svg`}>Go to our FAQ</CtaPill>
        </div>
      </div>
    </section>
  )
}
