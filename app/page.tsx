// app/page.tsx
import SmoothScrollProvider from '@/components/SmoothScrollProvider'
import PortfolioChrome from '@/components/PortfolioChrome'
import TopBar from '@/components/TopBar'
import Hero01 from '@/components/Hero01'
import AboutWall02 from '@/components/AboutWall02'
import Manifesto02 from '@/components/Manifesto02'
import LanyardShowcase03 from '@/components/LanyardShowcase03'
import Services04 from '@/components/Services04'
import Clients06 from '@/components/Clients06'
import Freelance05 from '@/components/Freelance05'
import Contact07 from '@/components/Contact07'
import SiteFooter from '@/components/SiteFooter'

export default function Home() {
  return (
    <SmoothScrollProvider>
      <PortfolioChrome>
        <TopBar />
        <main id="main-content">
          <Hero01 />
          <AboutWall02 />
          <Manifesto02 />
          <Services04 />
          <LanyardShowcase03 />
          <Clients06 />
          <Freelance05 />
          <Contact07 />
        </main>
        <SiteFooter />
      </PortfolioChrome>
    </SmoothScrollProvider>
  )
}
