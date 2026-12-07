import type { BusinessInformation, BusinessSocialLink } from './businessInformation'
import { isWhatsAppLink } from './footerSettings'

export function getContactChannels(information: BusinessInformation) {
  const links = information.socialLinks.filter(link => !isWhatsAppLink(link))
  const messenger = links.find(link => /messenger|m\.me/i.test(`${link.icon} ${link.href}`))
  const telegram = links.find(link => /telegram|t\.me/i.test(`${link.icon} ${link.href}`))
  return {
    messengerHref: messenger?.href ?? 'https://m.me/bravobraziliansteakhouse',
    telegramHref: telegram?.href ?? 'https://t.me/BravoBrazilianSteakhouse',
    socialLinks: links,
  }
}
