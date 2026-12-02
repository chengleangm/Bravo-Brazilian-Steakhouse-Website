import {
  createDefaultFooterSettings,
  isSafeFooterHref,
  parseFooterSettings,
  type FooterSettings,
} from './footerSettings'

export type BusinessSocialLink = {
  label: string
  value: string
  href: string
  icon: string
}

export type BusinessOpeningHours = {
  day: string
  time: string
  note: string
  icon: string
}

export type BusinessInformation = {
  restaurantName: string
  description: string
  headerLogoUrl: string
  footerLogoUrl: string
  phoneNumbers: string[]
  emailAddress: string
  addressLabel: string
  addressHref: string
  neighborhood: string
  googleMapsUrl: string
  googleMapsEmbedUrl: string
  whatsappLabel: string
  whatsappHref: string
  reservationWhatsappHref: string
  socialLinks: BusinessSocialLink[]
  openingHours: BusinessOpeningHours[]
}

const DEFAULT_GOOGLE_MAPS_URL = 'https://maps.app.goo.gl/M9Yce1YsMLbfiKqU8'
const DEFAULT_RESERVATION_WHATSAPP_HREF = 'https://wa.me/85510231121'
const DEFAULT_GOOGLE_MAPS_EMBED_URL =
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d7818.48391752572!2d104.9155739!3d11.5344932!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3109513d047ee727%3A0x8ea23f9513babd9e!2sBravo%20Steakhouse%20Churrascaria!5e0!3m2!1sen!2skh!4v1780715930751!5m2!1sen!2skh'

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

function isSafeHttpsUrl(value: unknown): value is string {
  if (!isSafeFooterHref(value)) return false
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

function isSafeImageUrl(value: unknown): value is string {
  if (!isSafeFooterHref(value)) return false
  if (value.startsWith('/')) return true
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

function isSafeWhatsAppUrl(value: unknown): value is string {
  if (!isSafeHttpsUrl(value)) return false
  const hostname = new URL(value).hostname.toLowerCase()
  return hostname === 'wa.me' || hostname === 'api.whatsapp.com'
}

function isPhoneArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= 10 && value.every(readPhone)
}

function isSocialLinks(value: unknown): value is BusinessSocialLink[] {
  return (
    Array.isArray(value) &&
    value.length <= 10 &&
    value.every(
      (item) =>
        isRecord(item) &&
        readText(item.label, 80) &&
        readText(item.value, 120) &&
        isSafeHttpsUrl(item.href) &&
        readText(item.icon, 80) &&
        /^fa-(solid|brands|regular) fa-[a-z0-9-]+$/.test(item.icon),
    )
  )
}

function isOpeningHours(value: unknown): value is BusinessOpeningHours[] {
  return (
    Array.isArray(value) &&
    value.length <= 14 &&
    value.every(
      (item) =>
        isRecord(item) &&
        readText(item.day, 40) &&
        readText(item.time, 120) &&
        readText(item.note, 120, true) &&
        readText(item.icon, 80) &&
        /^fa-[a-z0-9-]+$/.test(item.icon),
    )
  )
}

function footerSettingsForDefaults(value?: unknown): FooterSettings {
  if (value === undefined || value === null) return createDefaultFooterSettings()
  const parsed = parseFooterSettings(value)
  if (!parsed) throw new Error('Stored footer settings are invalid')
  return parsed
}

export function createDefaultBusinessInformation(footerValue?: unknown): BusinessInformation {
  const footer = footerSettingsForDefaults(footerValue)
  return {
    restaurantName: footer.restaurantName,
    description: footer.description,
    headerLogoUrl: '/logo.png',
    footerLogoUrl: footer.logoUrl,
    phoneNumbers: [...footer.phoneNumbers],
    emailAddress: footer.emailAddress,
    addressLabel: footer.addressLabel,
    addressHref: footer.addressHref,
    neighborhood: 'Toul Tom Poung, Phnom Penh',
    googleMapsUrl: DEFAULT_GOOGLE_MAPS_URL,
    googleMapsEmbedUrl: DEFAULT_GOOGLE_MAPS_EMBED_URL,
    whatsappLabel: footer.whatsappLabel,
    whatsappHref: footer.whatsappHref,
    reservationWhatsappHref: DEFAULT_RESERVATION_WHATSAPP_HREF,
    socialLinks: footer.socialLinks.map((link) => ({
      ...link,
      value:
        link.label === 'Facebook'
          ? 'Bravo Steakhouse'
          : link.label === 'Instagram' || link.label === 'TikTok'
            ? '@bravobraziliansteakhouse'
            : link.label,
    })),
    openingHours: footer.openingHours.map((hours, index) => ({
      ...hours,
      note: index === 0 ? 'Lunch and dinner service' : 'Weekend lunch and dinner',
      icon: index === 0 ? 'fa-calendar-day' : 'fa-sun',
    })),
  }
}

export function parseBusinessInformation(
  value: unknown,
  defaults: BusinessInformation = createDefaultBusinessInformation(),
): BusinessInformation | null {
  if (!isRecord(value)) return null

  const reservationWhatsappHref =
    'reservationWhatsappHref' in value
      ? value.reservationWhatsappHref
      : defaults.reservationWhatsappHref

  if (!('phoneNumbers' in value) && 'phoneNumber' in value) {
    if (!readPhone(value.phoneNumber)) return null
    const phoneNumbers = [...defaults.phoneNumbers]
    phoneNumbers[1] = value.phoneNumber
    return { ...defaults, phoneNumbers }
  }

  if (
    !readText(value.restaurantName, 120) ||
    !readText(value.description, 500) ||
    !isSafeImageUrl(value.headerLogoUrl) ||
    !isSafeImageUrl(value.footerLogoUrl) ||
    !isPhoneArray(value.phoneNumbers) ||
    !readText(value.emailAddress, 254, true) ||
    (value.emailAddress !== '' &&
      (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.emailAddress) ||
        !isSafeFooterHref(`mailto:${value.emailAddress}`))) ||
    !readText(value.addressLabel, 160) ||
    !isSafeFooterHref(value.addressHref) ||
    !readText(value.neighborhood, 120) ||
    !isSafeHttpsUrl(value.googleMapsUrl) ||
    typeof value.googleMapsEmbedUrl !== 'string' ||
    !isSafeHttpsUrl(value.googleMapsEmbedUrl) ||
    new URL(value.googleMapsEmbedUrl).hostname !== 'www.google.com' ||
    !new URL(value.googleMapsEmbedUrl).pathname.startsWith('/maps/embed') ||
    !readText(value.whatsappLabel, 80) ||
    !isSafeWhatsAppUrl(value.whatsappHref) ||
    !isSafeWhatsAppUrl(reservationWhatsappHref) ||
    !isSocialLinks(value.socialLinks) ||
    !isOpeningHours(value.openingHours)
  ) {
    return null
  }

  return {
    restaurantName: value.restaurantName,
    description: value.description,
    headerLogoUrl: value.headerLogoUrl,
    footerLogoUrl: value.footerLogoUrl,
    phoneNumbers: [...value.phoneNumbers],
    emailAddress: value.emailAddress,
    addressLabel: value.addressLabel,
    addressHref: value.addressHref,
    neighborhood: value.neighborhood,
    googleMapsUrl: value.googleMapsUrl,
    googleMapsEmbedUrl: value.googleMapsEmbedUrl,
    whatsappLabel: value.whatsappLabel,
    whatsappHref: value.whatsappHref,
    reservationWhatsappHref,
    socialLinks: value.socialLinks.map((link) => ({ ...link })),
    openingHours: value.openingHours.map((hours) => ({ ...hours })),
  }
}

export function readLegacyBusinessDefaults(footerValue: unknown, contactValue: unknown) {
  const defaults = createDefaultBusinessInformation(footerValue)
  if (contactValue === null || contactValue === undefined) return defaults
  const parsed = parseBusinessInformation(contactValue, defaults)
  if (!parsed) throw new Error('Stored contact information is invalid')
  return parsed
}
