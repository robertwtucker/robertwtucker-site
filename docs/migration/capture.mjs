// Baseline screenshot capture for the Astro migration (Phase 0, re-run in Phase 9).
// playwright-core is not a project dep: install it in a scratch dir and run from there:
//   cd <scratch> && npm i playwright-core@1 && node <repo>/docs/migration/capture.mjs <outDir> [baseUrl] [onlyPageName]
// Uses the system Chrome (channel: 'chrome'). Theme is forced via localStorage.theme + prefers-color-scheme.
// Scrolls are 'instant': html has scroll-smooth, and a mid-animation capture shifts the sticky header.
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
const require = createRequire(process.cwd() + '/')
const { chromium } = require('playwright-core')

const outDir = process.argv[2]
const base = process.argv[3] ?? 'http://localhost:3000'
const only = process.argv[4]
mkdirSync(outDir, { recursive: true })

const pages = {
  home: '/',
  blog: '/blog/',
  'blog-page-2': '/blog/page/2/',
  'post-banner': '/blog/turning-the-lights-back-on/',
  'post-plain': '/blog/unix-timestamps/',
  'post-toc': '/blog/kafka2scaler/',
  'post-youtube': '/blog/finovate-2017/',
  tags: '/tags/',
  'tag-ai': '/tags/ai/',
  about: '/about/',
  projects: '/projects/',
  speaking: '/speaking/',
  404: '/this-page-does-not-exist/',
}
const viewports = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
}

const browser = await chromium.launch({ channel: 'chrome' })
for (const theme of ['light', 'dark']) {
  for (const [vpName, vp] of Object.entries(viewports)) {
    const ctx = await browser.newContext({ ...vp, colorScheme: theme })
    await ctx.addInitScript((t) => localStorage.setItem('theme', t), theme)
    const page = await ctx.newPage()
    for (const [name, path] of Object.entries(pages)) {
      if (only && name !== only) continue
      const res = await page.goto(base + path, { waitUntil: 'networkidle' })
      const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'))
      if (isDark !== (theme === 'dark')) throw new Error(`${path}: theme ${theme} not applied`)
      await page.evaluate(() => document.fonts.ready)
      // Scroll through so loading="lazy" iframes/images load, then return to top
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 400) {
          window.scrollTo({ top: y, behavior: 'instant' })
          await new Promise((r) => setTimeout(r, 50))
        }
        window.scrollTo({ top: 0, behavior: 'instant' })
      })
      for (const frame of await page.locator('iframe').all()) {
        await frame.scrollIntoViewIfNeeded()
        await page.waitForTimeout(3000)
      }
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(500)
      const file = `${outDir}/${name}--${theme}--${vpName}.png`
      await page.screenshot({ path: file, fullPage: true })
      // Full-page capture doesn't composite cross-origin iframes; shoot them separately
      for (const [i, frame] of (await page.locator('iframe').all()).entries()) {
        await frame.screenshot({ path: file.replace('.png', `--iframe${i}.png`) })
      }
      console.log(res.status(), file.split('/').pop())
    }
    await ctx.close()
  }
}
await browser.close()
