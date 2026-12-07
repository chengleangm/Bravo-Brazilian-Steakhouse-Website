import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { chromium, type Page } from '@playwright/test'

const base = process.env.HTTP_SMOKE_BASE_URL || 'http://127.0.0.1:3100'
const password = 'local-test-password-not-production'
const root = path.resolve(process.env.CLIENT_UPDATE_TEST_ROOT || '.migration-tests/client-updates-browser')
const snapshotPath = path.join(root, 'snapshot.json')
const messengerHref = 'https://m.me/bravo-ui-regression'
const telegramHref = 'https://t.me/bravo-ui-regression'

type ApiResult = { status: number; data: any; etag: string | null }
type Snapshot = {
  contact: Record<string, any>
  events: Record<string, any>
  catering: Record<string, any>
  about: unknown
  menu: unknown
}

async function readApi(page: Page, endpoint: string): Promise<ApiResult> {
  return page.evaluate(async (url): Promise<ApiResult> => {
    const response = await fetch(url, {
      cache: 'no-store',
      headers: { 'X-Admin-Editor': '1' },
    })
    return {
      status: response.status,
      data: await response.json().catch(() => null),
      etag: response.headers.get('etag'),
    }
  }, endpoint)
}

async function putApi(page: Page, endpoint: string, value: unknown) {
  return page.evaluate(async ({ url, body }) => {
    const current = await fetch(url, {
      cache: 'no-store',
      headers: { 'X-Admin-Editor': '1' },
    })
    const etag = current.headers.get('etag')
    if (!etag) throw new Error(`Missing content version for ${url}`)
    const response = await fetch(url, {
      method: 'PUT',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'If-Match': etag },
      body: JSON.stringify(body),
    })
    return { status: response.status, data: await response.json().catch(() => null) }
  }, { url: endpoint, body: value })
}

async function login(page: Page) {
  await page.goto(`${base}/admin`)
  await page.getByPlaceholder('Enter admin password').fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.waitForURL('**/admin/dashboard')
}

async function expectNoWhatsApp(page: Page, route: string) {
  await page.goto(`${base}${route}`)
  await page.waitForLoadState('networkidle')
  const text = (await page.locator('body').innerText()).toLowerCase()
  const hrefs: string[] = await page.locator('a').evaluateAll((anchors) =>
    anchors.map((anchor) => anchor.getAttribute('href') ?? ''),
  )
  assert.ok(!text.includes('whatsapp'), `${route} has visible WhatsApp text`)
  assert.ok(!hrefs.some((href) => /wa\.me|whatsapp/i.test(href)), `${route} has a WhatsApp link`)
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
  assert.ok(fits, `${route} overflows at ${page.viewportSize()?.width}px`)
}

async function setOverlay(page: Page, target: number) {
  const slider = page.getByLabel('Dark overlay opacity')
  const current = Number(await slider.inputValue())
  assert.equal(Math.abs((target - current) % 5), 0, 'overlay value must match the slider step')
  const key = target >= current ? 'ArrowRight' : 'ArrowLeft'
  for (let step = 0; step < Math.abs(target - current) / 5; step += 1) {
    await slider.press(key)
  }
}

async function saveEvents(page: Page) {
  const [response] = await Promise.all([
    page.waitForResponse((response) =>
      response.url().endsWith('/api/admin/events') && response.request().method() === 'PUT',
    ),
    page.getByRole('button', { name: 'Save promotions banner settings' }).click(),
  ])
  assert.equal(response.status(), 200)
}

async function saveCatering(page: Page) {
  const [response] = await Promise.all([
    page.waitForResponse((response) =>
      response.url().endsWith('/api/admin/catering-content') && response.request().method() === 'PUT',
    ),
    page.getByRole('button', { name: 'Save catering content' }).click(),
  ])
  assert.equal(response.status(), 200)
  await page.getByText('Catering content saved!', { exact: true }).waitFor()
}

async function validateApiInputs(page: Page) {
  const contact = await readApi(page, '/api/admin/contact-information')
  const badContact = await putApi(page, '/api/admin/contact-information', {
    ...contact.data,
    phoneNumbers: ['invalid'],
  })
  assert.equal(badContact.status, 400, 'invalid business information must be rejected')

  const events = await readApi(page, '/api/admin/events')
  const badEvents = await putApi(page, '/api/admin/events', {
    ...events.data,
    heroOverlayOpacity: 101,
  })
  assert.equal(badEvents.status, 400, 'overlay values outside 0-100 must be rejected')

  const catering = await readApi(page, '/api/admin/catering-content')
  const badCatering = await putApi(page, '/api/admin/catering-content', {
    ...catering.data,
    packages: catering.data.packages.map((pkg: Record<string, any>, index: number) =>
      index === 0 ? { ...pkg, min: 0 } : pkg,
    ),
  })
  assert.equal(badCatering.status, 400, 'invalid package minimums must be rejected')
}

async function testContactSettings(page: Page) {
  const contact = await readApi(page, '/api/admin/contact-information')
  assert.equal(contact.status, 200)
  const socialLinks = (contact.data.socialLinks as Record<string, string>[]).filter((link) =>
    !/whatsapp|wa\.me|messenger|m\.me|telegram|t\.me/i.test(`${link.label} ${link.href} ${link.icon}`),
  )
  socialLinks.push(
    { label: 'Messenger', value: 'Regression Messenger', href: messengerHref, icon: 'fa-brands fa-facebook-messenger' },
    { label: 'Telegram', value: 'Regression Telegram', href: telegramHref, icon: 'fa-brands fa-telegram' },
  )
  const saved = await putApi(page, '/api/admin/contact-information', {
    ...contact.data,
    socialLinks,
    whatsappLabel: null,
    whatsappHref: 'javascript:legacy-invalid-value',
    reservationWhatsappHref: 'https://example.invalid/legacy',
  })
  assert.equal(saved.status, 200, `legacy WhatsApp values must not block a business information save: ${JSON.stringify(saved.data)}`)
  assert.equal('whatsappHref' in saved.data.data, false)

  await page.goto(`${base}/admin/contact-information`)
  await page.waitForLoadState('networkidle')
  assert.ok(!(await page.locator('input').evaluateAll((inputs) =>
    inputs.some((input) => /whatsapp/i.test(`${input.getAttribute('aria-label')} ${input.getAttribute('placeholder')}`)),
  )), 'the admin contact form must not have WhatsApp fields')
  const [businessSave] = await Promise.all([
    page.waitForResponse((response) =>
      response.url().endsWith('/api/admin/contact-information') && response.request().method() === 'PUT',
    ),
    page.getByRole('button', { name: 'Save Business Information' }).click(),
  ])
  assert.equal(businessSave.status(), 200, 'business information must save without WhatsApp fields')

  for (const route of ['/contact', '/catering', '/location', '/']) {
    await page.goto(`${base}${route}`)
    await page.waitForLoadState('networkidle')
    const foundMessenger = await page.locator(`a[href="${messengerHref}"]`).count()
    const foundTelegram = await page.locator(`a[href="${telegramHref}"]`).count()
    assert.ok(foundMessenger > 0, `${route} must use the saved Messenger destination`)
    assert.ok(foundTelegram > 0, `${route} must use the saved Telegram destination`)
    const text = (await page.locator('body').innerText()).toLowerCase()
    assert.ok(!text.includes('whatsapp'), `${route} must not show WhatsApp`)
    assert.equal(await page.locator('a[href*="wa.me"], a[href*="whatsapp"]').count(), 0)
  }
}

async function testPromotions(page: Page, originalEvents: Record<string, any>) {
  assert.equal(originalEvents.heroShowText, undefined, 'legacy events content should not contain the new text setting')
  await page.goto(`${base}/promotions`)
  await page.waitForLoadState('networkidle')
  assert.equal(await page.getByText('Exclusive Deals', { exact: true }).count(), 1, 'legacy promotions should keep their existing hero text visible')

  await page.goto(`${base}/admin/events`)
  await page.getByLabel('Dark overlay opacity').waitFor()
  assert.equal(await page.getByLabel('Show automatic hero text').isChecked(), true)
  const preview = page.locator('img[alt="hero"]')
  await preview.waitFor()
  const previewSize = await preview.evaluate((image) => {
    const element = image as HTMLImageElement
    return { width: element.naturalWidth, height: element.naturalHeight }
  })
  assert.ok(previewSize.width > 0 && previewSize.height > 0, 'admin preview image must load')
  assert.ok(await page.getByText('Recommended banner: 1920 x 720 pixels (8:3).').count() > 0)

  await page.getByLabel('Show automatic hero text').check()
  await setOverlay(page, 50)
  await saveEvents(page)
  await page.reload()
  await page.waitForLoadState('networkidle')
  assert.equal(await page.getByLabel('Show automatic hero text').isChecked(), true)
  assert.equal(await page.getByLabel('Dark overlay opacity').inputValue(), '50')
  await page.goto(`${base}/promotions`)
  await page.waitForLoadState('networkidle')
  await page.getByRole('heading', { name: 'PROMOTIONS' }).waitFor()
  let overlay = page.locator('section[aria-label="Promotions banner"] > div.bg-black')
  assert.equal(await overlay.evaluate((element) => getComputedStyle(element).opacity), '0.5')
  const banner = page.locator('section[aria-label="Promotions banner"] > img')
  await banner.waitFor()
  await page.waitForFunction(() => {
    const image = document.querySelector('section[aria-label="Promotions banner"] > img')
    return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0
  })
  const dimensions = await banner.evaluate((image) => {
    const element = image as HTMLImageElement
    const bounds = element.getBoundingClientRect()
    return { naturalWidth: element.naturalWidth, naturalHeight: element.naturalHeight, width: bounds.width, height: bounds.height }
  })
  const nativeRatio = dimensions.naturalWidth / dimensions.naturalHeight
  const renderedRatio = dimensions.width / dimensions.height
  assert.ok(Math.abs(nativeRatio - renderedRatio) < 0.02, 'banner must display at its original aspect ratio')

  await page.goto(`${base}/admin/events`)
  await page.getByLabel('Dark overlay opacity').waitFor()
  await setOverlay(page, 100)
  await saveEvents(page)
  await page.goto(`${base}/promotions`)
  await page.waitForLoadState('networkidle')
  overlay = page.locator('section[aria-label="Promotions banner"] > div.bg-black')
  assert.equal(await overlay.evaluate((element) => getComputedStyle(element).opacity), '1')

  await page.goto(`${base}/admin/events`)
  await page.getByLabel('Dark overlay opacity').waitFor()
  await page.getByLabel('Show automatic hero text').uncheck()
  await setOverlay(page, 0)
  await saveEvents(page)
  await page.goto(`${base}/promotions`)
  await page.waitForLoadState('networkidle')
  assert.equal(await page.getByText('Exclusive Deals', { exact: true }).count(), 0)
  overlay = page.locator('section[aria-label="Promotions banner"] > div.bg-black')
  assert.equal(await overlay.evaluate((element) => getComputedStyle(element).opacity), '0')

  const after = await readApi(page, '/api/admin/events')
  assert.deepEqual(after.data.promotions, originalEvents.promotions, 'promotion descriptions, images and offers must remain unchanged')

  await page.goto(`${base}/admin/events`)
  await page.getByLabel('Dark overlay opacity').waitFor()
  await page.getByLabel('Show automatic hero text').check()
  await setOverlay(page, 50)
  await saveEvents(page)
}

async function testCateringEditor(page: Page, original: Record<string, any>) {
  assert.deepEqual(
    original.packages.map((pkg: Record<string, any>) => [pkg.name, pkg.price, pkg.min]),
    [['Classic BBQ', '$20.50', 50], ['Premium BBQ', '$25.50', 40], ['Deluxe BBQ', '$28.50', 30]],
  )
  assert.equal(original.packages[1].accent, true)
  assert.equal(original.packages[1].badge, 'Most Popular')
  const originalFeatures = original.packages.map((pkg: Record<string, any>) => [...pkg.features])

  await page.goto(`${base}/admin/catering`)
  await page.getByRole('button', { name: 'Add package' }).waitFor()
  await page.getByRole('button', { name: 'Add package' }).click()
  await page.getByText('Name', { exact: true }).last().locator('xpath=..').locator('input').fill('Browser QA Package')
  await page.getByText('Price', { exact: true }).last().locator('xpath=..').locator('input').fill('$9.99')
  await page.getByText('Min Guests', { exact: true }).last().locator('xpath=..').locator('input').fill('7')
  await page.getByText('Badge', { exact: true }).last().locator('xpath=..').locator('input').fill('Most Popular')
  await page.getByRole('button', { name: 'Mark as Featured' }).last().click()
  await page.getByRole('button', { name: 'Add included item to Browser QA Package' }).click()
  await page.getByPlaceholder('e.g. 8 grilled meat cuts').last().fill('Temporary QA included item')
  await saveCatering(page)

  let saved = await readApi(page, '/api/admin/catering-content')
  assert.equal(saved.data.packages.length, 4)
  const qaPackage = saved.data.packages[3]
  assert.deepEqual([qaPackage.name, qaPackage.price, qaPackage.min], ['Browser QA Package', '$9.99', 7])
  assert.deepEqual(qaPackage.features, ['Temporary QA included item'])
  assert.equal(qaPackage.accent, true)
  assert.equal(qaPackage.badge, 'Most Popular')
  assert.equal(qaPackage.visible, false)

  await page.goto(`${base}/catering`)
  await page.waitForLoadState('networkidle')
  assert.equal(await page.getByText('Classic BBQ', { exact: true }).count(), 1)
  assert.equal(await page.getByText('Browser QA Package', { exact: true }).count(), 0, 'hidden packages must not be public')

  await page.goto(`${base}/admin/catering`)
  await page.getByRole('button', { name: 'Show package' }).last().click()
  await saveCatering(page)
  await page.goto(`${base}/catering`)
  await page.waitForLoadState('networkidle')
  assert.equal(await page.getByText('Browser QA Package', { exact: true }).count(), 1)

  await page.goto(`${base}/admin/catering`)
  await page.getByRole('button', { name: 'Move Browser QA Package up' }).click()
  await page.getByRole('button', { name: 'Hide package' }).nth(2).click()
  await saveCatering(page)
  saved = await readApi(page, '/api/admin/catering-content')
  assert.deepEqual(saved.data.packages.map((pkg: Record<string, any>) => pkg.name), [
    'Classic BBQ', 'Premium BBQ', 'Browser QA Package', 'Deluxe BBQ',
  ])
  assert.equal(saved.data.packages[2].visible, false)
  assert.deepEqual(
    saved.data.packages.slice(0, 2).map((pkg: Record<string, any>) => pkg.features),
    originalFeatures.slice(0, 2),
    'retained package items must not be changed by management actions',
  )
}

async function verifyAfterRestart(page: Page, snapshot: Snapshot) {
  const contact = await readApi(page, '/api/admin/contact-information')
  assert.ok(contact.data.socialLinks.some((link: Record<string, string>) => link.href === messengerHref))
  assert.ok(contact.data.socialLinks.some((link: Record<string, string>) => link.href === telegramHref))

  const events = await readApi(page, '/api/admin/events')
  assert.equal(events.data.heroShowText, true)
  assert.equal(events.data.heroOverlayOpacity, 50)
  assert.deepEqual(events.data.promotions, snapshot.events.promotions)

  const catering = await readApi(page, '/api/admin/catering-content')
  assert.deepEqual(catering.data.packages.map((pkg: Record<string, any>) => pkg.name), [
    'Classic BBQ', 'Premium BBQ', 'Browser QA Package', 'Deluxe BBQ',
  ])
  assert.equal(catering.data.packages[2].visible, false)
  assert.deepEqual(catering.data.packages[2].features, ['Temporary QA included item'])

  const about = await readApi(page, '/api/admin/about-content')
  const menu = await readApi(page, '/api/admin/menu-items')
  assert.deepEqual(about.data, snapshot.about, 'About content must remain unchanged')
  assert.deepEqual(menu.data, snapshot.menu, 'menu content must remain unchanged')

  await page.goto(`${base}/catering`)
  await page.waitForLoadState('networkidle')
  assert.equal(await page.getByText('Browser QA Package', { exact: true }).count(), 0)
  await page.goto(`${base}/promotions`)
  await page.waitForLoadState('networkidle')
  await page.getByRole('heading', { name: 'PROMOTIONS' }).waitFor()
  const overlay = page.locator('section[aria-label="Promotions banner"] > div.bg-black')
  assert.equal(await overlay.evaluate((element) => getComputedStyle(element).opacity), '0.5')
}

async function cleanupSnapshot(page: Page, snapshot: Snapshot) {
  const deleteNewPackage = await page.evaluate(async () => {
    const current = await fetch('/api/admin/catering-content', {
      cache: 'no-store',
      headers: { 'X-Admin-Editor': '1' },
    })
    const data = await current.json()
    const etag = current.headers.get('etag')
    if (!etag) throw new Error('Missing catering content version')
    const response = await fetch('/api/admin/catering-content', {
      method: 'PUT',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'If-Match': etag },
      body: JSON.stringify(data),
    })
    return response.status
  })
  assert.equal(deleteNewPackage, 200)

  for (const [endpoint, value] of [
    ['/api/admin/contact-information', snapshot.contact],
    ['/api/admin/events', snapshot.events],
    ['/api/admin/catering-content', snapshot.catering],
  ] as const) {
    const restored = await putApi(page, endpoint, value)
    assert.equal(restored.status, 200, `restore ${endpoint}`)
  }
  assert.deepEqual((await readApi(page, '/api/admin/catering-content')).data, snapshot.catering)
  await fs.unlink(snapshotPath)
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const errors: string[] = []
  const apiFailures: string[] = []
  const navigationAborts: string[] = []
  const origin = new URL(base).origin
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('requestfailed', (request) => {
    const url = new URL(request.url())
    if (url.origin === origin && url.pathname.startsWith('/api/')) {
      const errorText = request.failure()?.errorText ?? 'unknown failure'
      const message = `${request.method()} ${url.pathname}: ${errorText}`
      if (errorText === 'net::ERR_ABORTED') navigationAborts.push(message)
      else apiFailures.push(message)
    }
  })
  page.on('response', (response) => {
    const url = new URL(response.url())
    if (url.origin === origin && url.pathname.startsWith('/api/') && response.status() >= 500) {
      apiFailures.push(`${response.request().method()} ${url.pathname}: HTTP ${response.status()}`)
    }
  })

  try {
    const phase = process.argv[2] || 'exercise'
    if (phase === 'exercise') {
      await fs.mkdir(root, { recursive: true })
      const protectedPage = await context.newPage()
      await protectedPage.goto(`${base}/admin/catering`)
      assert.ok(new URL(protectedPage.url()).pathname === '/admin', 'unauthorized admin pages must redirect to login')
      const unauthenticatedStatus = await protectedPage.evaluate(async () =>
        (await fetch('/api/admin/status', { cache: 'no-store' })).status,
      )
      assert.equal(unauthenticatedStatus, 401, 'unauthorized admin API access must fail')
      await protectedPage.close()

      await login(page)
      const [contact, events, catering, about, menu] = await Promise.all([
        readApi(page, '/api/admin/contact-information'),
        readApi(page, '/api/admin/events'),
        readApi(page, '/api/admin/catering-content'),
        readApi(page, '/api/admin/about-content'),
        readApi(page, '/api/admin/menu-items'),
      ])
      for (const result of [contact, events, catering, about, menu]) assert.equal(result.status, 200)
      const snapshot: Snapshot = {
        contact: contact.data,
        events: events.data,
        catering: catering.data,
        about: about.data,
        menu: menu.data,
      }
      await fs.writeFile(snapshotPath, JSON.stringify(snapshot, null, 2))

      await testContactSettings(page)
      await validateApiInputs(page)
      await testPromotions(page, snapshot.events)
      await testCateringEditor(page, snapshot.catering)

      await page.getByRole('button', { name: 'Sign out' }).click()
      await page.waitForURL('**/admin')
      await login(page)
      await page.goto(`${base}/admin/events`)
      assert.equal(await page.getByLabel('Show automatic hero text').isChecked(), true)
      assert.equal(await page.getByLabel('Dark overlay opacity').inputValue(), '50')
      await page.goto(`${base}/admin/catering`)
      const persisted = await readApi(page, '/api/admin/catering-content')
      assert.equal(persisted.data.packages[2].visible, false)
      console.log('PASS: auth, contact settings, API validation, banner controls, catering CRUD/visibility/order, and logout/login')
    } else if (phase === 'verify-after-restart') {
      const snapshot = JSON.parse(await fs.readFile(snapshotPath, 'utf8')) as Snapshot
      await login(page)
      await verifyAfterRestart(page, snapshot)
      await page.goto(`${base}/admin/catering`)
      await page.getByRole('button', { name: 'Show package' }).last().click()
      await saveCatering(page)
      let confirmationType: string | undefined
      page.once('dialog', async (dialog) => {
        confirmationType = dialog.type()
        await dialog.accept()
      })
      await page.getByRole('button', { name: 'Delete package' }).nth(2).click()
      assert.equal(confirmationType, 'confirm')
      await saveCatering(page)
      const afterDelete = await readApi(page, '/api/admin/catering-content')
      assert.deepEqual(afterDelete.data.packages, snapshot.catering.packages)
      await cleanupSnapshot(page, snapshot)
      console.log('PASS: content survives application restart; temporary content restored and removed')
    } else {
      throw new Error(`Unknown browser smoke phase: ${phase}`)
    }

    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      for (const route of ['/catering', '/promotions', '/contact', '/location']) {
        await expectNoWhatsApp(page, route)
      }
      await page.goto(`${base}/catering`)
      await page.waitForLoadState('networkidle')
      const grid = page.locator('div.grid.grid-cols-1').filter({ hasText: 'Classic BBQ' }).first()
      const columns: number[] = await grid.evaluate((element) =>
        getComputedStyle(element).gridTemplateColumns.split(' ').map((value) => Number.parseFloat(value)),
      )
      assert.equal(columns.length, width >= 1024 ? 3 : width >= 640 ? 2 : 1)
      if (width >= 1024) assert.ok(Math.max(...columns) - Math.min(...columns) < 2, 'desktop package cards must have equal widths')
    }

    assert.deepEqual(errors, [], 'browser page runtime errors')
    assert.deepEqual(apiFailures, [], 'unexpected failed API requests')
    console.log(`PASS: responsive layouts at 1440, 768, 390 and 320px; no browser errors or failed API requests (${navigationAborts.length} API requests aborted during page navigation)`)
  } finally {
    await context.close()
    await browser.close()
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack ?? error.message : 'Client update browser smoke failed')
  process.exitCode = 1
})
