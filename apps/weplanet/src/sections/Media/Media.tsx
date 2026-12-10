'use client'
import { Img, List, Text } from '@cms/react'
import type { CSSProperties } from 'react'
import s from './Media.module.css'

const A = '/assets/media'

type Logo = {
  id: string
  name: string
  img: string
  /** logo box size from the design */
  w: number
  h: number
  /** crop of the padded source png inside the box (percentages from Figma); omitted = contain */
  crop?: CSSProperties
  quote?: string
}

const logos: Logo[] = [
  { id: 'nyt', name: 'The New York Times', img: `${A}/logo-0.png`, w: 89, h: 67, quote: '' },
  { id: 'reuters', name: 'Reuters', img: `${A}/logo-1.png`, w: 90, h: 50, quote: '“Give genes a chance”' },
  { id: 'times', name: 'The Times', img: `${A}/logo-2.png`, w: 101, h: 50, crop: { width: '104.35%', height: '158.82%', left: '-1.94%', top: '-29.41%' }, quote: '“Give genes a chance”' },
  { id: 'telegraph', name: 'The Telegraph', img: `${A}/logo-3.png`, w: 122, h: 50, crop: { width: '85.81%', height: '117.39%', left: '7.69%', top: '-8.7%' }, quote: '“Pot Noodle faces EU ‘flavour’ ban”' },
  { id: 'lepoint', name: 'Le Point', img: `${A}/logo-4.png`, w: 114, h: 48, crop: { width: '96.1%', height: '127.11%', left: '1.95%', top: '10.55%' }, quote: '“UK may ban veggie ‘burger’ and ‘sausage’ labels under EU trade deal”' },
  { id: 'svd', name: 'SvD', img: `${A}/logo-5.png`, w: 109, h: 49, crop: { width: '61.16%', height: '102.04%', left: '19.72%', top: '16.33%' }, quote: '“Pot Noodle faces EU ‘flavour’ ban”' },
  { id: 'euractiv', name: 'Euractiv', img: `${A}/logo-6.png`, w: 125, h: 44, crop: { width: '94.66%', height: '151.52%', left: '3.59%', top: '3.03%' }, quote: '“Pot Noodle faces EU ‘flavour’ ban”' },
  { id: 'press', name: 'Press', img: `${A}/logo-7.png`, w: 128, h: 49, crop: { width: '92.69%', height: '136.05%', left: '1.57%', top: '12.93%' }, quote: '“Pot Noodle faces EU ‘flavour’ ban”' },
]

export function Media() {
  return (
    <section className={s.section}>
      <div className={s.inner}>
        <div className={s.headingRow}>
          <h2 className={`h1 ${s.title}`}>
            <Text k="home.media.titleA" className={s.line}>WePlanet</Text>
            <Text k="home.media.titleB" className={s.line}>in the media.</Text>
          </h2>
          <Text k="home.media.body" as="p" className={`text-md ${s.body}`}>
            WePlanet’s campaigns and thought leaders in the news. Journalists come to us for evidence, data and people who can speak to it.
          </Text>
        </div>
      </div>

      <div className={s.strip}>
        <List k="home.media.logos" items={logos} className={s.track}>
          {(item) => (
            <a href="#" className={`${s.cell} ${item.d.quote ? '' : s.cellPlain}`} aria-label={item.d.name}>
              <span className={s.logo} style={{ width: item.d.w, height: item.d.h }}>
                <Img
                  k={item.key('logo')}
                  src={item.d.img}
                  alt={item.d.name}
                  className={item.d.crop ? s.logoCrop : s.logoContain}
                  style={item.d.crop}
                />
              </span>
              {item.d.quote ? <Text k={item.key('quote')} as="span" className={s.quote}>{item.d.quote}</Text> : null}
            </a>
          )}
        </List>
      </div>
    </section>
  )
}
