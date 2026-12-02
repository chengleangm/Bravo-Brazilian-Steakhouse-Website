import assert from 'node:assert/strict'
import path from 'node:path'
import { chromium } from '@playwright/test'

const base = process.env.HTTP_SMOKE_BASE_URL || 'http://localhost:3100'
const localPassword = 'local-test-password-not-production'

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } })
      const page = await context.newPage()
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))

      await page.goto(`${base}/admin`)
      await page.getByPlaceholder('Enter admin password').fill(localPassword)
      await page.getByRole('button', { name: 'Sign in', exact: true }).click()
      await page.waitForURL('**/admin/dashboard')

      for (const route of [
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
      ]) {
        await page.goto(`${base}${route}`)
        await page.waitForLoadState('networkidle')
        assert.ok(await page.locator('h1').first().textContent(), `${route} has an editor heading`)
        const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
        assert.ok(fits, `${route} overflows at ${width}px`)
      }

      if (width === 390) {
        await page.goto(`${base}/admin/contact-information`)
        await page.waitForLoadState('networkidle')
        await page.locator('input').nth(0).fill('Bravo UI Persistence Check')
        await page.locator('input').nth(6).fill('Temporary UI Test Address')
        await page.locator('input').nth(13).fill('https://wa.me/85511122333')
        await page.locator('input').nth(14).fill('https://wa.me/85544455666')
        await page.locator('input').nth(19).fill('https://www.facebook.com/bravo-ui-test')
        const [businessSave] = await Promise.all([
          page.waitForResponse((response) =>
            response.url().endsWith('/api/admin/contact-information') &&
            response.request().method() === 'PUT',
          ),
          page.getByRole('button', { name: 'Save Business Information' }).click(),
        ])
        assert.equal(businessSave.status(), 200)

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
        await page.locator('a[href="https://wa.me/85511122333"]').last().waitFor()
        await page.goto(`${base}/`)
        await page.locator('a[aria-label^="Chat on"]').waitFor()
        assert.equal(
          await page.locator('a[aria-label^="Chat on"]').getAttribute('href'),
          'https://wa.me/85511122333',
        )
        await page.locator('a[href="https://wa.me/85544455666"]').first().waitFor()
        await page.locator('footer a[href="https://www.facebook.com/bravo-ui-test"]').waitFor()
      }

      assert.deepEqual(errors, [], `Browser runtime errors at ${width}px`)
      await context.close()
      console.log(`PASS: admin editors and navigation render without overflow at ${width}px`)
    }
    console.log('PASS: business info, distinct WhatsApp destinations, social link, logo, About, footer, and public refresh')
  } finally {
    await browser.close()
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack ?? error.message : 'Content editor browser smoke failed')
  process.exitCode = 1
})
