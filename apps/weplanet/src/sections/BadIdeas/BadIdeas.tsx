'use client'
import { CmsLink, Img, List, Text } from '@cms/react'
import { CtaPill } from '@/components/CtaPill'
import s from './BadIdeas.module.css'

const A = '/assets/badideas'

const platforms = [
  { id: 'youtube', name: 'YouTube', icon: `${A}/icon-youtube.svg`, w: 34, h: 25 },
  { id: 'apple', name: 'Apple Podcasts', icon: `${A}/icon-podcasts.svg`, w: 34, h: 24 },
  { id: 'spotify', name: 'Spotify', icon: `${A}/icon-spotify.svg`, w: 34, h: 24 },
  { id: 'amazon', name: 'Amazon Music', icon: `${A}/icon-amazon.svg`, w: 34, h: 24 },
  { id: 'pocketcasts', name: 'Pocket Casts', icon: `${A}/icon-pocketcasts.svg`, w: 24, h: 24 },
]

const episode = { tag: 'Episode #47', date: 'Sep 28, 2026', title: 'Genomic techniques and gene editing', img: `${A}/thumb.png` }
const episodes = ['ep1', 'ep2', 'ep3', 'ep4', 'ep5', 'ep6'].map((id) => ({ id, ...episode }))

export function BadIdeas() {
  return (
    <section className={s.section}>
      <div className={s.inner}>
        <div className={s.intro}>
          <h2 className={`h2 ${s.title}`}>
            <Text k="home.badideas.titleA">Saving the world from </Text>
            <Text k="home.badideas.titleB" className={s.accent}>bad ideas</Text>
          </h2>
          <Text k="home.badideas.subtitle" as="p" className={`text-lg ${s.subtitle}`}>The conversation the green movement isn’t having </Text>

          <div className={s.listen}>
            <Text k="home.badideas.listenLabel" as="p" className={`eyebrow ${s.listenLabel}`}>LISTEN ON:</Text>
            <List k="home.badideas.platforms" items={platforms} className={s.platforms}>
              {(item) => (
                <div className={s.platform}>
                  <CmsLink
                    k={item.key('link')}
                    href="#"
                    aria-label={item.d.name}
                    className={s.platformLink}
                    before={<Img k={item.key('icon')} src={item.d.icon} alt={item.d.name} width={item.d.w} height={item.d.h} className={s.platformIcon} />}
                  />
                </div>
              )}
            </List>
          </div>

          <div className={s.host}>
            <div className={s.hostPhoto}>
              <Img k="home.badideas.hostPhoto" src={`${A}/host.png`} alt="Michael Shermer" />
            </div>
            <Text k="home.badideas.hostText" as="p" className={`text-sm ${s.hostText}`}>
              The Michael Shermer Show is a series of long-form conversations between Dr. Michael Shermer and leading scientists, philosophers, historians, scholars
            </Text>
          </div>
        </div>

        <List k="home.badideas.episodes" items={episodes} className={s.grid}>
          {(item) => (
            <article className={s.card}>
              <a href="#" className={s.thumb} aria-label={item.d.title}>
                <Img k={item.key('image')} src={item.d.img} alt="" />
                <span className={s.thumbTint} aria-hidden />
              </a>
              <div className={s.cardText}>
                <div className={s.meta}>
                  <Text k={item.key('tag')} className={`eyebrow-sm ${s.tag}`}>{item.d.tag}</Text>
                  <Text k={item.key('date')} className={s.date}>{item.d.date}</Text>
                </div>
                <Text k={item.key('title')} as="h3" className={`h5 ${s.cardTitle}`}>{item.d.title}</Text>
              </div>
            </article>
          )}
        </List>

        <div className={s.cta}>
          <CtaPill k="home.badideas.cta" href="#" color="var(--dark-green)" arrowSrc={`${A}/arrow-green.svg`}>Explore more Episodes</CtaPill>
        </div>
      </div>
    </section>
  )
}
