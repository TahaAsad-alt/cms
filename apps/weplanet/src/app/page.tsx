import { CmsProvider } from '@cms/react'
import { getCmsContent } from '@cms/react/server'
import { cms } from '@/lib/cms'
import { Header } from '@/sections/Header/Header'
import { Hero } from '@/sections/Hero/Hero'
import { Ticker } from '@/sections/Ticker/Ticker'
import { Champions } from '@/sections/Champions/Champions'
import { Panes } from '@/sections/Panes/Panes'
import { BigQuestions } from '@/sections/BigQuestions/BigQuestions'
import { Chapters } from '@/sections/Chapters/Chapters'
import { Conversations } from '@/sections/Conversations/Conversations'
import { BadIdeas } from '@/sections/BadIdeas/BadIdeas'
import { Media } from '@/sections/Media/Media'
import { Vision } from '@/sections/Vision/Vision'
import { Join } from '@/sections/Join/Join'
import { Footer } from '@/sections/Footer/Footer'

export default async function Home() {
  const content = await getCmsContent(cms, '/')
  return (
    <CmsProvider content={content} path="/">
      <div style={{ position: 'relative' }}>
        <Header />
        <Hero />
      </div>
      <main>
        <Ticker pull="calc(var(--slant) + 7px)" />
        <Champions />
        <Panes />
        <BigQuestions />
        <Chapters />
        <Conversations />
        <Ticker cmsKey="home.ticker2" variant="purple" pull="calc(var(--slant) + 29px)" />
        <BadIdeas />
        {/* Media -> Vision -> Join must stay adjacent: their slanted tops overlap the section above */}
        <Media />
        <Vision />
        <Join />
      </main>
      <Footer />
    </CmsProvider>
  )
}
