import test from 'node:test'
import assert from 'node:assert/strict'
import { createDefaultBusinessInformation, parseBusinessInformation } from '../app/lib/businessInformation'
import { createDefaultFooterSettings, parseFooterSettings } from '../app/lib/footerSettings'
import { getContactChannels } from '../app/lib/contactChannels'
import { validCateringContent, visiblePackages } from '../app/lib/cateringContent'
import catering from '../data/catering-content.json'

test('business and footer saves accept missing or empty obsolete WhatsApp fields', () => {
  const business = createDefaultBusinessInformation()
  const parsedBusiness = parseBusinessInformation({
    ...business,
    whatsappLabel: null,
    whatsappHref: 'javascript:alert(1)',
    reservationWhatsappHref: 'https://example.com',
  })
  assert.ok(parsedBusiness)
  assert.equal('whatsappHref' in parsedBusiness, false)

  const footer = createDefaultFooterSettings()
  const parsedFooter = parseFooterSettings({
    ...footer,
    whatsappLabel: null,
    whatsappHref: 'javascript:alert(1)',
  })
  assert.ok(parsedFooter)
  assert.equal('whatsappHref' in parsedFooter, false)
})

test('saved Messenger and Telegram destinations survive while WhatsApp socials are excluded', () => {
  const business = createDefaultBusinessInformation()
  business.socialLinks = [
    { label: 'Messenger', value: 'Book', href: 'https://m.me/saved-bravo', icon: 'fa-brands fa-facebook-messenger' },
    { label: 'Telegram', value: 'Contact', href: 'https://t.me/saved-bravo', icon: 'fa-brands fa-telegram' },
    { label: 'WhatsApp', value: 'Old', href: 'https://wa.me/85510231121', icon: 'fa-brands fa-whatsapp' },
  ]
  const channels = getContactChannels(business)
  assert.equal(channels.messengerHref, business.socialLinks[0].href)
  assert.equal(channels.telegramHref, business.socialLinks[1].href)
  assert.equal(channels.socialLinks.length, 2)
  assert.deepEqual(channels.socialLinks.map(link => link.href), [
    'https://m.me/saved-bravo',
    'https://t.me/saved-bravo',
  ])
})

test('package visibility and ordering preserve full package content', () => {
  const packages = structuredClone(catering.packages)
  const changed = [packages[2], { ...packages[0], visible: false }, packages[1]]
  assert.ok(validCateringContent({ ...catering, packages: changed }))
  assert.deepEqual(visiblePackages(changed), [packages[2], packages[1]])
  assert.ok(validCateringContent({ ...catering, packages: [] }))
  assert.equal(validCateringContent({ ...catering, packages: [{ ...packages[0], min: -1 }] }), false)
  assert.deepEqual(packages.map(p => [p.name, p.price, p.min]), [['Classic BBQ', '$20.50', 50], ['Premium BBQ', '$25.50', 40], ['Deluxe BBQ', '$28.50', 30]])
  assert.equal(packages[1].accent, true)
  assert.equal(packages[1].badge, 'Most Popular')
})
