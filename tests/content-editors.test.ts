import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createDefaultBusinessInformation,
  parseBusinessInformation,
  readLegacyBusinessDefaults,
} from '../app/lib/businessInformation'
import { createDefaultFooterSettings } from '../app/lib/footerSettings'
import { createDefaultAboutContent, parseAboutContent } from '../app/lib/aboutContent'

test('legacy contact documents upgrade without losing saved footer business details', () => {
  const footer = createDefaultFooterSettings()
  footer.restaurantName = 'Saved Bravo name'
  footer.phoneNumbers[1] = '+855 78 111 222'
  footer.logoUrl = '/media/brand/footer-logo.png'
  const legacyFooter = {
    ...footer,
    whatsappHref: 'not-a-valid-url',
    socialLinks: [
      ...footer.socialLinks,
      { label: 'WhatsApp', href: 'https://wa.me/85578111222', icon: 'fa-brands fa-whatsapp' },
    ],
  }

  const information = readLegacyBusinessDefaults(legacyFooter, { phoneNumber: '+855 12 345 678' })

  assert.equal(information.restaurantName, 'Saved Bravo name')
  assert.equal(information.phoneNumbers[1], '+855 12 345 678')
  assert.equal(information.footerLogoUrl, '/media/brand/footer-logo.png')
  assert.ok(information.socialLinks.every((link) => !/whatsapp|wa\.me/i.test(`${link.label} ${link.href} ${link.icon}`)))
})

test('business information ignores obsolete WhatsApp fields and rejects unsafe links and invalid map embeds', () => {
  const defaults = createDefaultBusinessInformation()

  const withLegacyWhatsApp = parseBusinessInformation({
    ...defaults,
    whatsappHref: 'javascript:alert(1)',
    reservationWhatsappHref: 'https://example.com',
  })
  assert.ok(withLegacyWhatsApp)
  assert.equal('whatsappHref' in withLegacyWhatsApp, false)
  assert.equal(
    parseBusinessInformation({
      ...defaults,
      googleMapsEmbedUrl: 'https://attacker.example/maps/embed',
    }),
    null,
  )
  assert.equal(parseBusinessInformation(defaults)?.restaurantName, defaults.restaurantName)
})

test('About page defaults are valid and cannot be mutated through returned values', () => {
  const defaults = createDefaultAboutContent()
  defaults.values[0].title = 'Changed locally'

  const freshDefaults = createDefaultAboutContent()
  assert.equal(freshDefaults.values[0].title, 'Our Mission')
  assert.ok(parseAboutContent(freshDefaults))
  assert.equal(
    parseAboutContent({ ...freshDefaults, reasons: [{ icon: 'fa-solid fa-xmark', title: '', body: 'x' }] }),
    null,
  )
})
