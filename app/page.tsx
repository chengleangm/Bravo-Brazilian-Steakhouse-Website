import { About } from './components/About'
import { pageMetadata } from './lib/siteConfig'
export const generateMetadata = () => pageMetadata('/')
import { Dishes } from './components/Dishes'
import { Experience } from './components/Experience'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { ImageStrip } from './components/ImageStrip'
import { ReservationCTA } from './components/ReservationCTA'
import { Specials } from './components/Specials'
import { Testimonials } from './components/Testimonials'

export default function Home() {
  return (
    <div className="min-h-screen bg-[#120807]">
      <Header />
      <main>
        <Hero />
        <About />
        <ImageStrip />
        <Dishes />
        <Specials />
        <Experience />
        <Testimonials />
        <ReservationCTA />
      </main>
      <Footer />
    </div>
  )
}
