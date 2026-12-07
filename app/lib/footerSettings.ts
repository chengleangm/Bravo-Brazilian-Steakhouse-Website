export type FooterSettings = {
  restaurantName: string
  description: string
  logoUrl: string
  sectionTitles: {
    contact: string
    social: string
    hours: string
    navigation: string
  }
  phoneNumbers: string[]
  emailAddress: string
  addressLabel: string
  addressHref: string
  telegramLabel: string
  telegramHref: string
  socialLinks: Array<{
    label: string
    href: string
    icon: string
  }>
  openingHours: Array<{
    day: string
    time: string
  }>
  navigationLinks: Array<{
    label: string
    href: string
  }>
  copyrightText: string
  copyrightYearOverride: string
  reserveLabel: string
  reserveHref: string
  callLabel: string
}

export function createDefaultFooterSettings(): FooterSettings {
  return {
    restaurantName: 'BRAVO Brazilian BBQ',
    description: 'Fire-grilled dining in Phnom Penh, Cambodia.',
    logoUrl: '/logo.png',
    sectionTitles: {
      contact: 'Contact',
      social: 'Follow Us',
      hours: 'Hours',
      navigation: 'Quick Links',
    },
    phoneNumbers: ['023 218 211', '+855 78 938 333', '078 853 441'],
    emailAddress: '',
    addressLabel: 'Phnom Penh, Cambodia',
    addressHref: '/contact',
    telegramLabel: 'Telegram',
    telegramHref: 'https://t.me/BravoBrazilianSteakhouse',
    socialLinks: [
      {
        label: 'Facebook',
        href: 'https://www.facebook.com/bravosteakhousechurrascaria',
        icon: 'fa-brands fa-facebook-f',
      },
      {
        label: 'Instagram',
        href: 'https://www.instagram.com/bravobraziliansteakhouse/',
        icon: 'fa-brands fa-instagram',
      },
      {
        label: 'TikTok',
        href: 'https://www.tiktok.com/@bravobraziliansteakhouse',
        icon: 'fa-brands fa-tiktok',
      },
    ],
    openingHours: [
      { day: 'Mon - Fri', time: '11:00 AM – 2:30 PM\n5:30 PM – 10:30 PM' },
      { day: 'Sat - Sun', time: '11:30 AM – 3:00 PM\n5:30 PM – 10:30 PM' },
    ],
    navigationLinks: [
      { label: 'Home', href: '/' },
      { label: 'Menu', href: '/menu' },
      { label: 'Location', href: '/contact' },
      { label: 'Promotions', href: '/promotions' },
      { label: 'Catering Services', href: '/catering' },
      { label: 'Our Story', href: '/about' },
      { label: 'Gallery', href: '/gallery' },
    ],
    copyrightText: 'All rights reserved.',
    copyrightYearOverride: '',
    reserveLabel: 'Reserve a table',
    reserveHref: '/contact#reservation',
    callLabel: 'Call now',
  }
}

export function phoneNumberToHref(phoneNumber: string) {
  return `tel:${phoneNumber.replace(/[^\d+]/g, '')}`
}

export function isSafeFooterHref(value: unknown): value is string {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.length > 2048 ||
    value !== value.trim() ||
    /[\u0000-\u001f\\]/.test(value)
  ) {
    return false
  }

  if (value.startsWith('/')) return !value.startsWith('//')

  try {
    const url = new URL(value)
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol)
  } catch {
    return false
  }
}

export function isWhatsAppLink(link: { label: string; href: string; icon: string }) {
  return /whatsapp|wa\.me/i.test(`${link.label} ${link.href} ${link.icon}`)
}

function isSafeFooterImageUrl(value: unknown): value is string {
  if (!isSafeFooterHref(value)) return false
  if (value.startsWith('/')) return true
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readText(value: unknown, maxLength: number, allowEmpty = false): value is string {
  return (
    typeof value === 'string' &&
    value.length <= maxLength &&
    (allowEmpty || value.trim().length > 0) &&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)
  )
}

function readPhone(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 32 || !/^\+?[0-9][0-9\s().-]*$/.test(value)) {
    return false
  }
  const digits = value.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}

function readLinkArray(
  value: unknown,
  maxItems: number,
  iconRequired: true,
): value is FooterSettings['socialLinks']
function readLinkArray(
  value: unknown,
  maxItems: number,
  iconRequired: false,
): value is FooterSettings['navigationLinks']
function readLinkArray(value: unknown, maxItems: number, iconRequired: boolean): boolean {
  if (!Array.isArray(value) || value.length > maxItems) return false
  return value.every((item) => {
    if (!isRecord(item) || !readText(item.label, 80) || !isSafeFooterHref(item.href)) return false
    if (!iconRequired) return true
    return (
      readText(item.icon, 80) &&
      /^fa-(solid|brands|regular) fa-[a-z0-9-]+$/.test(item.icon)
    )
  })
}

export function parseFooterSettings(value: unknown): FooterSettings | null {
  if (!isRecord(value) || !isRecord(value.sectionTitles)) return null

  const titles = value.sectionTitles
  if (
    !readText(value.restaurantName, 120) ||
    !readText(value.description, 500) ||
    !isSafeFooterImageUrl(value.logoUrl) ||
    !readText(titles.contact, 80) ||
    !readText(titles.social, 80) ||
    !readText(titles.hours, 80) ||
    !readText(titles.navigation, 80) ||
    !Array.isArray(value.phoneNumbers) ||
    value.phoneNumbers.length > 10 ||
    !value.phoneNumbers.every(readPhone) ||
    !readText(value.emailAddress, 254, true) ||
    (value.emailAddress !== '' &&
      (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.emailAddress) ||
        !isSafeFooterHref(`mailto:${value.emailAddress}`))) ||
    !readText(value.addressLabel, 120) ||
    !isSafeFooterHref(value.addressHref) ||
    !readText(value.telegramLabel, 80) ||
    !isSafeFooterHref(value.telegramHref) ||
    !readLinkArray(value.socialLinks, 10, true) ||
    !value.socialLinks.every((item) => {
      if (!isRecord(item) || typeof item.href !== 'string') return false
      try {
        return new URL(item.href).protocol === 'https:'
      } catch {
        return false
      }
    }) ||
    !Array.isArray(value.openingHours) ||
    value.openingHours.length > 14 ||
    !value.openingHours.every(
      (item) =>
        isRecord(item) &&
        readText(item.day, 40) &&
        readText(item.time, 120),
    ) ||
    !readLinkArray(value.navigationLinks, 20, false) ||
    !readText(value.copyrightText, 160) ||
    !readText(value.copyrightYearOverride, 4, true) ||
    (value.copyrightYearOverride !== '' && !/^\d{4}$/.test(value.copyrightYearOverride)) ||
    !readText(value.reserveLabel, 80) ||
    !isSafeFooterHref(value.reserveHref) ||
    !readText(value.callLabel, 80)
  ) {
    return null
  }

  return {
    restaurantName: value.restaurantName,
    description: value.description,
    logoUrl: value.logoUrl,
    sectionTitles: {
      contact: titles.contact,
      social: titles.social,
      hours: titles.hours,
      navigation: titles.navigation,
    },
    phoneNumbers: [...value.phoneNumbers],
    emailAddress: value.emailAddress,
    addressLabel: value.addressLabel,
    addressHref: value.addressHref,
    telegramLabel: value.telegramLabel,
    telegramHref: value.telegramHref,
    socialLinks: value.socialLinks.filter((item) => !isWhatsAppLink(item)).map((item) => ({
      label: item.label,
      href: item.href,
      icon: item.icon,
    })),
    openingHours: value.openingHours.map((item) => ({ day: item.day, time: item.time })),
    navigationLinks: value.navigationLinks.map((item) => ({
      label: item.label,
      href: item.href,
    })),
    copyrightText: value.copyrightText,
    copyrightYearOverride: value.copyrightYearOverride,
    reserveLabel: value.reserveLabel,
    reserveHref: value.reserveHref,
    callLabel: value.callLabel,
  }
}
