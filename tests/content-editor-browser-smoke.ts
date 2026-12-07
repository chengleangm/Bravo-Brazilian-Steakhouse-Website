import assert from 'node:assert/strict'
import path from 'node:path'
import { chromium } from '@playwright/test'

const base = process.env.HTTP_SMOKE_BASE_URL || 'http://localhost:3100'
const localPassword = 'local-test-password-not-production'

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const width of [320, 390, 768, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } })
      const page = await context.newPage()
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))

      await page.goto(`${base}/admin`)
      await page.getByPlaceholder('Enter admin password').fill(localPassword)
      await page.getByRole('button', { name: 'Sign in', exact: true }).click()
      await page.waitForURL('**/admin/dashboard')

      const allAdminRoutes = [
        '/admin/dashboard',
        '/admin/hero-content',
        '/admin/home-sections',
        '/admin/page-images',
        '/admin/images',
        '/admin/promo-video',
        '/admin/menu',
        '/admin/events',
        '/admin/catering',
        '/admin/gallery',
        '/admin/short-videos',
        '/admin/settings',
        '/admin/contact-information',
        '/admin/about-content',
      ]
      const adminRoutes = width === 390 || width === 1440
        ? allAdminRoutes
        : ['/admin/catering', '/admin/events', '/admin/contact-information']
      for (const route of adminRoutes) {
        await page.goto(`${base}${route}`)
        await page.waitForLoadState('networkidle')
        assert.ok(await page.locator('h1').first().textContent(), `${route} has an editor heading`)
        const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
        assert.ok(fits, `${route} overflows at ${width}px`)
      }

      if (width === 390) {
        await page.goto(`${base}/admin/contact-information`)
        await page.waitForLoadState('networkidle')
        await page.getByText('Restaurant name', { exact: true }).locator('xpath=..').locator('input').fill('Bravo UI Persistence Check')
        await page.getByText('Restaurant address or area', { exact: true }).locator('xpath=..').locator('input').fill('Temporary UI Test Address')
        await page.getByText('Profile URL', { exact: true }).first().locator('xpath=..').locator('input').fill('https://www.facebook.com/bravo-ui-test')
        let socialLinkCount = await page.getByText('Platform label', { exact: true }).count()
        const socialValues = [
          ['Messenger', 'Bravo UI test Messenger', 'https://m.me/bravo-ui-test', 'fa-brands fa-facebook-messenger'],
          ['Telegram', 'Bravo UI test Telegram', 'https://t.me/bravo-ui-test', 'fa-brands fa-telegram'],
        ]
        for (const [label, displayName, href, icon] of socialValues) {
          let row = -1
          for (let index = 0; index < socialLinkCount; index += 1) {
            const existingLabel = await page.getByText('Platform label', { exact: true }).nth(index).locator('xpath=..').locator('input').inputValue()
            if (existingLabel === label) {
              row = index
              break
            }
          }
          if (row === -1) {
            row = socialLinkCount
            await page.getByRole('button', { name: 'Add social link' }).click()
            await page.getByText('Platform label', { exact: true }).nth(row).waitFor()
            socialLinkCount += 1
          }
          await page.getByText('Platform label', { exact: true }).nth(row).locator('xpath=..').locator('input').fill(label)
          await page.getByText('Display name', { exact: true }).nth(row).locator('xpath=..').locator('input').fill(displayName)
          await page.getByText('Profile URL', { exact: true }).nth(row).locator('xpath=..').locator('input').fill(href)
          await page.getByText('Font Awesome icon class', { exact: true }).nth(row).locator('xpath=..').locator('input').fill(icon)
        }
        const [businessSave] = await Promise.all([
          page.waitForResponse((response) =>
            response.url().endsWith('/api/admin/contact-information') &&
            response.request().method() === 'PUT',
          ),
          page.getByRole('button', { name: 'Save Business Information' }).click(),
        ])
        assert.equal(businessSave.status(), 200, await businessSave.text())

        const [logoUpload] = await Promise.all([
          page.waitForResponse((response) =>
            response.url().endsWith('/api/admin/upload') &&
            response.request().method() === 'POST',
          ),
          page.locator('input[type="file"]').nth(0).setInputFiles(path.resolve('public/logo.png')),
        ])
        assert.equal(logoUpload.status(), 200)
        await page.getByText('Logo uploaded and published in persistent storage.', { exact: true }).waitFor()
        assert.match(await page.locator('input').nth(2).inputValue(), /^\/media\/brand\//)
        await page.waitForFunction(() => {
          const image = document.querySelector('img[alt="Header logo preview"]')
          return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0
        })

        await page.goto(`${base}/admin/about-content`)
        await page.waitForLoadState('networkidle')
        await page.locator('input').nth(1).fill('Bravo UI About Persistence Check')
        const [aboutSave] = await Promise.all([
          page.waitForResponse((response) =>
            response.url().endsWith('/api/admin/about-content') &&
            response.request().method() === 'PUT',
          ),
          page.getByRole('button', { name: 'Save About Content' }).click(),
        ])
        assert.equal(aboutSave.status(), 200)

        await page.goto(`${base}/about`)
        await page.getByRole('heading', { name: 'Bravo UI About Persistence Check' }).waitFor()
        assert.ok(
          (await page.locator('body').innerText())
            .toLowerCase()
            .includes('bravo ui about persistence check'),
        )

        await page.goto(`${base}/admin/settings`)
        await page.waitForLoadState('networkidle')
        await page.getByLabel('Copyright text').fill('UI footer save persistence check')
        const [footerSave] = await Promise.all([
          page.waitForResponse((response) =>
            response.url().endsWith('/api/admin/footer-settings') &&
            response.request().method() === 'PUT',
          ),
          page.getByRole('button', { name: 'Save Changes' }).click(),
        ])
        assert.equal(footerSave.status(), 200)
        await page.reload()
        await page.waitForLoadState('networkidle')
        assert.equal(await page.getByLabel('Copyright text').inputValue(), 'UI footer save persistence check')

        await page.goto(`${base}/contact`)
        const publicLogo = page.locator('header img').first()
        await publicLogo.waitFor()
        assert.match(await publicLogo.getAttribute('src') ?? '', /\/media\/brand\//)
        await page.waitForFunction(() => {
          const image = document.querySelector('header img')
          return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0
        })
        await page.getByText('Temporary UI Test Address', { exact: true }).last().waitFor()
        await page.getByText('Bravo UI Persistence Check', { exact: false }).last().waitFor()
        await page.goto(`${base}/contact`)
        await page.locator('a[href="https://m.me/bravo-ui-test"]').last().waitFor()
        await page.locator('a[href="https://t.me/bravo-ui-test"]').last().waitFor()
        const contactText = (await page.locator('body').innerText()).toLowerCase()
        assert.ok(!contactText.includes('whatsapp'))
        assert.equal(await page.locator('a[href*="wa.me"], a[href*="whatsapp"]').count(), 0)
        await page.goto(`${base}/`)
        await page.locator('a[aria-label^="Chat on"]').waitFor()
        assert.equal(
          await page.locator('a[aria-label^="Chat on"]').getAttribute('href'),
          'https://m.me/bravo-ui-test',
        )
        await page.locator('a[href="https://t.me/bravo-ui-test"]').last().waitFor()
        await page.locator('footer a[href="https://www.facebook.com/bravo-ui-test"]').waitFor()
      }

      for (const route of ['/catering', '/promotions', '/contact', '/location']) {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(`${base}${route}`)
        await page.waitForLoadState('networkidle')
        const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
        assert.ok(fits, `${route} overflows at ${width}px`)
        const publicContent = (await page.locator('body').innerText()).toLowerCase()
        const hrefs: string[] = await page.locator('a').evaluateAll(anchors => anchors.map(anchor => anchor.getAttribute('href') ?? ''))
        assert.ok(!publicContent.includes('whatsapp'), `${route} displays WhatsApp text`)
        assert.ok(!hrefs.some(href => /wa\.me|whatsapp/i.test(href)), `${route} links to WhatsApp`)
      }

      assert.deepEqual(errors, [], `Browser runtime errors at ${width}px`)
      await context.close()
      console.log(`PASS: admin editors and navigation render without overflow at ${width}px`)
    }
    console.log('PASS: business info, Messenger and Telegram destinations, no public WhatsApp, logo, About, footer, and responsive pages')
  } finally {
    await browser.close()
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack ?? error.message : 'Content editor browser smoke failed')
  process.exitCode = 1
})
