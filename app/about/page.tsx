'use client'

import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Header } from '../components/Header'
import { Footer } from '../components/Footer'
import {
  createDefaultAboutContent,
  parseAboutContent,
} from '../lib/aboutContent'

const fadeUp = { hidden: { opacity: 0, y: 32 }, show: { opacity: 1, y: 0 } }
const fadeLeft = { hidden: { opacity: 0, x: -32 }, show: { opacity: 1, x: 0 } }
const fadeRight = { hidden: { opacity: 0, x: 32 }, show: { opacity: 1, x: 0 } }
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.1 } } }
const vp = { once: true, amount: 0.2 }

const DEFAULTS = {
  aboutHero: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1800&q=85',
  aboutStory: 'https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&w=700&q=80',
  aboutChurrascaria: 'https://images.unsplash.com/photo-1702741168115-cd3d9a682972?auto=format&fit=crop&w=1200&q=85',
  aboutTeamGroup: 'https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&w=700&q=80',
  aboutCTA: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1800&q=85',
}

const DEFAULT_TEAM = [
  { id: 1, name: 'Chef Carlos', title: 'Head Chef', description: '30 years grilling meat in São Paulo and Phnom Penh.', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=700&q=80' },
]

export default function AboutPage() {
  const [imgs, setImgs] = useState(DEFAULTS)
  const [teamMembers, setTeamMembers] = useState(DEFAULT_TEAM)
  const [content, setContent] = useState(createDefaultAboutContent)
  const [contentLoadFailed, setContentLoadFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/admin/page-images')
      .then(r => r.json())
      .then(d => setImgs(prev => ({ ...prev, ...d })))
      .catch(() => {})
    fetch('/api/admin/menu-items')
      .then(r => r.json())
      .then(d => { if (Array.isArray(d.teamMembers)) setTeamMembers(d.teamMembers) })
      .catch(() => {})
    fetch('/api/admin/about-content', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`About content could not be loaded (${response.status})`)
        const parsed = parseAboutContent(await response.json())
        if (!parsed) throw new Error('About content response is invalid')
        setContent(parsed)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        console.error(
          '[about page] Content could not be loaded:',
          error instanceof Error ? error.message : 'UnknownError',
        )
        setContentLoadFailed(true)
      })
    return () => controller.abort()
  }, [])

  const u = (src: string) => !src.includes('unsplash.com')

  return (
    <div className="min-h-screen bg-[#120807]">
      <Header />
      <main>
        {contentLoadFailed && (
          <p role="alert" className="relative z-10 bg-red-950 px-4 py-2 text-center text-sm text-red-100">
            About page content is temporarily unavailable. Please try again later.
          </p>
        )}

        {/* Hero */}
        <section className="relative flex min-h-[60vh] items-center justify-center overflow-hidden bg-[#120807] px-5 pb-12 pt-24 text-center text-white sm:min-h-screen sm:pb-16 sm:pt-32">
          <Image src={imgs.aboutHero} alt={content.heroTitle} fill priority sizes="100vw" className="object-cover object-center" unoptimized={u(imgs.aboutHero)} />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/30 to-black/75" />
          <div className="relative z-10">
            <p className="mb-3 text-[10px] font-black uppercase tracking-[0.3em] text-[#fd850b] sm:mb-4 sm:text-xs">{content.heroLocation}</p>
            <h1 className="font-serif text-3xl font-black uppercase leading-none drop-shadow-lg sm:text-5xl md:text-7xl">{content.heroTitle}</h1>
            <p className="mx-auto mt-4 max-w-sm text-sm text-white/80 sm:mt-6 sm:max-w-md sm:text-lg">{content.heroSubtitle}</p>
          </div>
        </section>

        {/* Our Story */}
        <section className="bg-[#FFF7ED] px-4 py-8 text-[#120807] sm:px-5 sm:py-20 lg:py-28">
          <div className="mx-auto grid max-w-6xl items-center gap-5 md:grid-cols-2 md:gap-16">
            <motion.div variants={fadeRight} initial="hidden" whileInView="show" viewport={vp} transition={{ duration: 0.7 }} className="relative order-1 h-44 overflow-hidden rounded shadow-lg sm:h-80 md:order-2 md:h-96">
              <Image src={imgs.aboutStory} alt="Brazilian steakhouse dining" fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" unoptimized={u(imgs.aboutStory)} />
            </motion.div>
            <motion.div variants={fadeLeft} initial="hidden" whileInView="show" viewport={vp} transition={{ duration: 0.7, delay: 0.1 }} className="order-2 md:order-1">
              <p className="mb-1.5 text-[10px] font-black uppercase tracking-widest text-[#fd850b] sm:mb-3 sm:text-xs">{content.storyEyebrow}</p>
              <h2 className="font-serif text-2xl font-black uppercase leading-tight sm:text-5xl md:text-6xl">{content.storyTitle}</h2>
              {content.storyParagraphs.map((paragraph, index) => (
                <p key={index} className={`${index === 0 ? 'mt-3 sm:mt-8' : 'mt-2 sm:mt-4'} text-sm leading-relaxed opacity-90 sm:text-lg`}>{paragraph}</p>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Churrascaria */}
        <section id="churrascaria" className="bg-[#120807] px-5 py-12 text-[#FFF7ED] sm:py-20 lg:py-28">
          <div className="mx-auto grid max-w-6xl items-center gap-8 md:grid-cols-2 md:gap-16">
            <motion.div variants={fadeLeft} initial="hidden" whileInView="show" viewport={vp} transition={{ duration: 0.7 }} className="relative h-56 overflow-hidden rounded shadow-lg sm:h-80 md:h-96 md:order-1">
              <Image src={imgs.aboutChurrascaria} alt="Churrasco grilling" fill priority sizes="(max-width:768px) 100vw, 50vw" className="object-cover" unoptimized={u(imgs.aboutChurrascaria)} />
            </motion.div>
            <motion.div variants={fadeRight} initial="hidden" whileInView="show" viewport={vp} transition={{ duration: 0.7, delay: 0.1 }} className="md:order-2">
              <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-[#fd850b] sm:mb-3 sm:text-xs">{content.churrascariaEyebrow}</p>
              <h2 className="font-serif text-3xl font-black uppercase leading-tight sm:text-5xl">{content.churrascariaTitle}</h2>
              {content.churrascariaParagraphs.map((paragraph, index) => (
                <p key={index} className={`${index === 0 ? 'mt-4 sm:mt-8' : 'mt-3 sm:mt-4'} text-sm leading-relaxed opacity-90 sm:text-lg`}>{paragraph}</p>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Mission & Values */}
        <section className="bg-[#FFF7ED] px-5 py-12 text-[#120807] sm:py-20 lg:py-28">
          <div className="mx-auto max-w-6xl">
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={vp} transition={{ duration: 0.65 }} className="mx-auto mb-8 max-w-2xl text-center sm:mb-14">
              <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-[#fd850b] sm:mb-3 sm:text-xs">{content.valuesEyebrow}</p>
              <h2 className="font-serif text-3xl font-black uppercase leading-tight sm:text-5xl">{content.valuesTitle}</h2>
            </motion.div>
            <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={vp} className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
              {content.values.map(({ icon, title, body }) => (
                <motion.div key={title} variants={fadeUp} transition={{ duration: 0.55 }} className="rounded border border-black/8 bg-white/60 p-4 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md sm:p-7">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#fd850b]/15 sm:mb-4 sm:h-16 sm:w-16">
                    <i className={`fa-solid ${icon} text-lg text-[#fd850b] sm:text-2xl`} />
                  </div>
                  <h3 className="mb-1 text-sm font-black leading-tight sm:mb-3 sm:text-xl">{title}</h3>
                  <p className="text-[11px] leading-relaxed opacity-80 sm:text-sm">{body}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Why Choose Bravo */}
        <section className="bg-[#120807] px-5 py-12 text-[#FFF7ED] sm:py-20 lg:py-28">
          <div className="mx-auto max-w-6xl">
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={vp} transition={{ duration: 0.65 }} className="mx-auto mb-8 max-w-2xl text-center sm:mb-14">
              <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-[#fd850b] sm:mb-3 sm:text-xs">{content.whyUsEyebrow}</p>
              <h2 className="font-serif text-3xl font-black uppercase leading-tight sm:text-5xl">{content.whyUsTitle}</h2>
            </motion.div>
            <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={vp} className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
              {content.reasons.map(({ icon, title, body }) => (
                <motion.div key={title} variants={fadeUp} transition={{ duration: 0.55 }} className="rounded border border-white/8 bg-white/5 p-4 transition-all hover:-translate-y-1 hover:shadow-xl sm:p-7">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#D4A373]/15 sm:mb-4 sm:h-16 sm:w-16">
                    <i className={`fa-solid ${icon} text-lg text-[#D4A373] sm:text-2xl`} />
                  </div>
                  <h3 className="mb-1 text-sm font-black leading-tight sm:mb-3 sm:text-xl">{title}</h3>
                  <p className="text-[11px] leading-relaxed opacity-80 sm:text-sm">{body}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Team Intro */}
        <section className="bg-[#FFF7ED] px-5 py-12 text-[#120807] sm:py-20 lg:py-28">
          <div className="mx-auto grid max-w-6xl items-center gap-8 md:grid-cols-2 md:gap-16">
            <motion.div variants={fadeLeft} initial="hidden" whileInView="show" viewport={vp} transition={{ duration: 0.7 }}>
              <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-[#fd850b] sm:mb-3 sm:text-xs">{content.teamEyebrow}</p>
              <h2 className="font-serif text-3xl font-black uppercase leading-tight sm:text-5xl">{content.teamTitle}</h2>
              {content.teamParagraphs.map((paragraph, index) => (
                <p key={index} className={`${index === 0 ? 'mt-4 sm:mt-8' : 'mt-3 sm:mt-4'} text-sm leading-relaxed opacity-90 sm:text-lg`}>{paragraph}</p>
              ))}
            </motion.div>
            <motion.div variants={fadeRight} initial="hidden" whileInView="show" viewport={vp} transition={{ duration: 0.7, delay: 0.1 }} className="relative h-56 overflow-hidden rounded shadow-lg sm:h-80 md:h-96">
              <Image src={imgs.aboutTeamGroup} alt="BRAVO team" fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" unoptimized={u(imgs.aboutTeamGroup)} />
            </motion.div>
          </div>
        </section>

        {/* Team Members */}
        <section className="bg-[#120807] px-5 py-12 text-[#FFF7ED] sm:py-20 lg:py-28">
          <div className="mx-auto max-w-4xl">
            {teamMembers.slice(0, 1).map((member) => (
              <motion.div key={member.id} variants={fadeUp} initial="hidden" whileInView="show" viewport={vp} transition={{ duration: 0.7 }} className="overflow-hidden rounded border border-white/8 bg-white/5 shadow-lg md:flex">
                <div className="relative h-64 w-full shrink-0 md:h-80 md:w-80 lg:h-96 lg:w-96">
                  <Image src={member.image} alt={member.name} fill sizes="(max-width:768px) 100vw, 384px" className="object-cover object-top" unoptimized={u(member.image)} />
                </div>
                <div className="flex flex-col justify-center p-6 sm:p-10">
                  <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-[#fd850b] sm:text-xs">{member.title}</p>
                  <h3 className="font-serif text-2xl font-black uppercase leading-tight sm:text-4xl">{member.name}</h3>
                  <div className="my-4 h-px w-12 bg-[#fd850b]/50 sm:my-6" />
                  <p className="text-sm leading-relaxed text-[#C7B8A8] sm:text-base">{member.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="relative overflow-hidden border-y border-[#D4A373]/18 bg-[#120807] px-5 py-12 text-[#FFF7ED] sm:px-8 sm:py-16 lg:px-10 lg:py-20">
          <Image src={imgs.aboutCTA} alt="" fill sizes="100vw" className="object-cover opacity-25" aria-hidden="true" unoptimized={u(imgs.aboutCTA)} />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(18,8,7,0.98)_0%,rgba(18,8,7,0.88)_48%,rgba(18,8,7,0.68)_100%)]" />

          <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={vp} transition={{ duration: 0.7 }} className="relative z-10 mx-auto grid max-w-6xl items-center gap-6 sm:gap-8 lg:grid-cols-[1fr_auto]">
            <div className="max-w-3xl">
              <p className="mb-2 text-[10px] font-black uppercase tracking-[0.24em] text-[#fd850b] sm:mb-4 sm:text-xs">{content.ctaEyebrow}</p>
              <h2 className="font-serif text-3xl font-black uppercase leading-tight sm:text-5xl md:text-6xl">{content.ctaTitle}</h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-[#f4d8c5] sm:mt-5 sm:text-base sm:leading-8 lg:text-lg">{content.ctaBody}</p>
            </div>
            <div className="flex flex-row gap-3 sm:flex-row lg:flex-col">
              <Link href="/contact#reservation" className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 bg-[#fd850b] px-5 py-3 text-xs font-black uppercase tracking-[0.14em] text-[#120807] shadow-[0_18px_44px_rgba(253,133,11,0.32)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_70px_rgba(253,133,11,0.5)] sm:min-h-14 sm:px-7 sm:py-4 sm:text-sm">
                <i className="fa-solid fa-calendar-check" aria-hidden="true" /> {content.ctaPrimaryLabel}
              </Link>
              <Link href="/menu" className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 border border-[#FFF7ED]/42 bg-black/20 px-5 py-3 text-xs font-black uppercase tracking-[0.14em] text-[#FFF7ED] backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-[#fd850b] hover:bg-[#fd850b] hover:text-[#120807] sm:min-h-14 sm:px-7 sm:py-4 sm:text-sm">
                <i className="fa-solid fa-utensils" aria-hidden="true" /> {content.ctaSecondaryLabel}
              </Link>
            </div>
          </motion.div>

          <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={vp} className="relative z-10 mx-auto mt-6 grid max-w-6xl gap-2 sm:mt-9 sm:gap-3 md:grid-cols-3">
            {content.ctaHighlights.map((item) => (
              <motion.div key={item} variants={fadeUp} transition={{ duration: 0.5 }} className="border border-[#D4A373]/18 bg-[#FFF7ED]/7 px-4 py-3 backdrop-blur sm:px-5 sm:py-4">
                <p className="text-xs font-black uppercase tracking-[0.12em] text-[#FFF7ED] sm:text-sm">{item}</p>
              </motion.div>
            ))}
          </motion.div>
        </section>

      </main>
      <Footer />
    </div>
  )
}
