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
  footer.whatsappHref = 'https://wa.me/85578111222'
  footer.logoUrl = '/media/brand/footer-logo.png'

  const information = readLegacyBusinessDefaults(footer, { phoneNumber: '+855 12 345 678' })

  assert.equal(information.restaurantName, 'Saved Bravo name')
  assert.equal(information.phoneNumbers[1], '+855 12 345 678')
  assert.equal(information.whatsappHref, 'https://wa.me/85578111222')
  assert.equal(information.reservationWhatsappHref, 'https://wa.me/85510231121')
  assert.equal(information.footerLogoUrl, '/media/brand/footer-logo.png')
})

test('business information rejects unsafe links and invalid map embeds', () => {
  const defaults = createDefaultBusinessInformation()

  assert.equal(
    parseBusinessInformation({ ...defaults, whatsappHref: 'javascript:alert(1)' }),
    null,
  )
  assert.equal(
    parseBusinessInformation({ ...defaults, reservationWhatsappHref: 'https://example.com' }),
    null,
  )
  assert.equal(
    parseBusinessInformation({
      ...defaults,
      googleMapsEmbedUrl: 'https://attacker.example/maps/embed',
    }),
    null,
  )
  assert.equal(parseBusinessInformation(defaults)?.restaurantName, defaults.restaurantName)

  const { reservationWhatsappHref: _legacyReservationHref, ...legacyDocument } = defaults
  assert.equal(
    parseBusinessInformation(legacyDocument)?.reservationWhatsappHref,
    defaults.reservationWhatsappHref,
  )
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
