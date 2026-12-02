'use client'

import Image from 'next/image'
import Link from 'next/link'
import { phoneNumberToHref } from '../lib/footerSettings'
import { useFooterSettings } from '../lib/useFooterSettings'

function ContactItem({ href, icon, label }: { href: string; icon: string; label: string }) {
  const isExternal = href.startsWith('http')
  return (
    <a
      href={href}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noreferrer' : undefined}
      className="group flex min-w-0 items-center gap-1.5 text-[0.6rem] leading-tight text-[#C7B8A8] transition hover:text-[#fd850b] sm:gap-3 sm:text-sm"
    >
      <span className="flex h-6 w-6 shrink-0 items-center justify-center bg-[#FFF7ED]/6 text-[0.6rem] text-[#fd850b] ring-1 ring-[#D4A373]/18 transition group-hover:bg-[#fd850b] group-hover:text-black sm:h-9 sm:w-9 sm:text-sm">
        <i className={icon} aria-hidden="true" />
      </span>
      <span className="min-w-0 truncate">{label}</span>
    </a>
  )
}

export function Footer() {
  const { settings, loadFailed } = useFooterSettings()
  const callPhone = settings.phoneNumbers[1] ?? settings.phoneNumbers[0]

  if (loadFailed) {
    return (
      <footer className="relative overflow-hidden border-t border-[#D4A373]/22 bg-[#050302] px-3 text-[#FFF7ED] sm:px-8 lg:px-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(253,133,11,0.16),transparent_34%),linear-gradient(180deg,rgba(18,8,7,0.78),rgba(0,0,0,0.96))]" />
        <p
          role="alert"
          className="relative mx-auto max-w-6xl py-6 text-sm text-[#C7B8A8] sm:py-12"
        >
          Footer information is temporarily unavailable.
        </p>
      </footer>
    )
  }

  const contactItems = [
    ...settings.phoneNumbers.map((phoneNumber) => ({
      href: phoneNumberToHref(phoneNumber),
      icon: 'fa-solid fa-phone',
      label: phoneNumber,
    })),
    {
      href: settings.addressHref,
      icon: 'fa-solid fa-map-pin',
      label: settings.addressLabel,
    },
    ...(settings.emailAddress
      ? [{
          href: `mailto:${settings.emailAddress}`,
          icon: 'fa-solid fa-envelope',
          label: settings.emailAddress,
        }]
      : []),
    {
      href: settings.whatsappHref,
      icon: 'fa-brands fa-whatsapp',
      label: settings.whatsappLabel,
    },
    {
      href: settings.telegramHref,
      icon: 'fa-brands fa-telegram',
      label: settings.telegramLabel,
    },
  ]

  return (
    <footer className="relative overflow-hidden border-t border-[#D4A373]/22 bg-[#050302] px-3 text-[#FFF7ED] sm:px-8 lg:px-10">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(253,133,11,0.16),transparent_34%),linear-gradient(180deg,rgba(18,8,7,0.78),rgba(0,0,0,0.96))]" />

      <div className="relative mx-auto grid max-w-6xl grid-cols-2 gap-x-3 gap-y-5 py-6 sm:gap-x-6 sm:gap-y-10 sm:py-12 lg:grid-cols-[1.2fr_1fr_0.75fr_0.9fr_0.8fr] lg:py-16">

        {/* Brand */}
        <div className="col-span-2 lg:col-span-1">
          <Link
            href="/"
            className="inline-flex items-center transition duration-300 hover:scale-[1.03]"
            aria-label={`${settings.restaurantName} home`}
          >
            {settings.logoUrl.startsWith('/') ? (
              <Image
                src={settings.logoUrl}
                alt={settings.restaurantName}
                width={240}
                height={166}
                className="h-11 w-auto object-contain sm:h-24"
              />
            ) : (
              <img
                src={settings.logoUrl}
                alt={settings.restaurantName}
                width={240}
                height={166}
                className="h-11 w-auto object-contain sm:h-24"
              />
            )}
          </Link>
          <p className="mt-2 max-w-xs text-[0.65rem] leading-4 text-[#C7B8A8] sm:mt-5 sm:text-sm sm:leading-7">
            {settings.restaurantName}.
            <br />
            {settings.description}
          </p>
        </div>

        {/* Contact */}
        <div>
          <h3 className="font-serif text-sm uppercase leading-none text-[#FFF7ED] sm:text-2xl">
            {settings.sectionTitles.contact}
          </h3>
          <div className="mt-2 grid gap-1.5 sm:mt-5 sm:gap-3">
            {contactItems.map((item, index) => (
              <ContactItem key={index} {...item} />
            ))}
          </div>
        </div>

        {/* Follow Us */}
        <div>
          <h3 className="font-serif text-sm uppercase leading-none text-[#FFF7ED] sm:text-2xl">
            {settings.sectionTitles.social}
          </h3>
          <div className="mt-2 grid gap-1.5 sm:mt-5 sm:gap-3">
            {settings.socialLinks.map((item, index) => (
              <ContactItem key={index} {...item} />
            ))}
          </div>
        </div>

        {/* Hours */}
        <div>
          <h3 className="font-serif text-sm uppercase leading-none text-[#FFF7ED] sm:text-2xl">
            {settings.sectionTitles.hours}
          </h3>
          <div className="mt-2 grid gap-1.5 text-[0.6rem] sm:mt-5 sm:gap-3 sm:text-sm">
            {settings.openingHours.map((item, index) => (
              <div
                key={index}
                className="border-b border-[#D4A373]/12 pb-1.5 last:border-b-0 sm:pb-3"
              >
                <p className="font-black uppercase text-[#fd850b]">{item.day}</p>
                <p className="mt-0.5 whitespace-pre-line leading-tight text-[#C7B8A8] sm:mt-1">
                  {item.time}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="font-serif text-sm uppercase leading-none text-[#FFF7ED] sm:text-2xl">
            {settings.sectionTitles.navigation}
          </h3>
          <nav
            className="mt-2 grid gap-y-1.5 text-[0.6rem] sm:mt-5 sm:gap-y-3 sm:text-sm"
            aria-label="Footer navigation"
          >
            {settings.navigationLinks.map((link, index) => (
              link.href.startsWith('/') ? (
                <Link
                  key={index}
                  href={link.href}
                  className="font-bold text-[#C7B8A8] transition hover:text-[#fd850b]"
                >
                  {link.label}
                </Link>
              ) : (
                <a
                  key={index}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-[#C7B8A8] transition hover:text-[#fd850b]"
                >
                  {link.label}
                </a>
              )
            ))}
          </nav>
        </div>
      </div>

      <div className="relative mx-auto flex max-w-6xl flex-col gap-2 border-t border-[#D4A373]/14 py-3 text-[0.58rem] leading-4 text-[#C7B8A8] sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:py-5 sm:text-xs sm:leading-5">
        <p className="max-w-[17rem] sm:max-w-none">
          &copy; {settings.copyrightYearOverride || new Date().getFullYear()} {settings.restaurantName}. {settings.copyrightText}
        </p>
        <div className="flex flex-wrap gap-2.5 sm:gap-4">
          <Link href={settings.reserveHref} className="transition hover:text-[#fd850b]">
            {settings.reserveLabel}
          </Link>
          {callPhone && (
            <a href={phoneNumberToHref(callPhone)} className="transition hover:text-[#fd850b]">
              {settings.callLabel}
            </a>
          )}
        </div>
      </div>
    </footer>
  )
}
