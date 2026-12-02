// @ts-check
import { defineConfig, fontProviders } from 'astro/config'
import mdx from '@astrojs/mdx'
import { satteri, satteriHeadingIdsPlugin } from '@astrojs/markdown-satteri'
import tailwindcss from '@tailwindcss/vite'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'

/** @typedef {import('@astrojs/markdown-satteri').SatteriProcessorOptions} SatteriOptions */
/** @typedef {Exclude<Extract<NonNullable<SatteriOptions['mdastPlugins']>[number], { name: string }>, Function>} MdastPlugin */
/** @typedef {Exclude<Extract<NonNullable<SatteriOptions['hastPlugins']>[number], { name: string }>, Function>} HastPlugin */
/** @typedef {Parameters<Extract<HastPlugin['element'], { filter: string[] }>['visit']>[0]} HastElement */

/**
 * `astro dev` has no search index: Pagefind builds it into dist/pagefind/ after `astro build`.
 * Serve the last-built one in dev so search works locally (results reflect that build).
 * @type {Extract<NonNullable<import('astro').ViteUserConfig['plugins']>[number], { name: string }>}
 */
const servePagefindInDev = {
  name: 'serve-pagefind-in-dev',
  apply: 'serve',
  configureServer(server) {
    const root = resolve('dist/pagefind')
    const types = /** @type {Record<string, string>} */ ({
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.json': 'application/json',
      '.wasm': 'application/wasm',
    })
    server.middlewares.use('/pagefind', (req, res, next) => {
      const rel = decodeURIComponent((req.url ?? '/').split('?')[0]).replace(/\/+$/, '')
      const file = resolve(root, `.${rel}`)
      if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile())
        return next()
      res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream')
      createReadStream(file).pipe(res)
    })
  },
}

/**
 * Markdown images, as pliny's remarkImgToJsx + next/image rendered them: lazy-loaded, and a
 * paragraph containing a local image (a path, not a full URL) renders as <div>, so those images
 * don't get the extra prose paragraph margins.
 * @type {MdastPlugin}
 */
const markdownImages = {
  name: 'markdown-images',
  image(node, ctx) {
    const data = /** @type {{ hProperties?: object }} */ (node.data ?? {})
    ctx.setField(node, 'data', {
      ...data,
      hProperties: { ...data.hProperties, loading: 'lazy', decoding: 'async' },
    })
  },
  paragraph(node, ctx) {
    if (node.children.some((child) => child.type === 'image' && !URL.canParse(child.url))) {
      ctx.setField(node, 'data', { ...node.data, hName: 'div' })
    }
  },
}

/** @param {string} d @returns {HastElement} */
const svgPath = (d) => ({ type: 'element', tagName: 'path', properties: { d }, children: [] })

// heroicon mini link (styled by .content-header-link / .linkicon). No whitespace text nodes
// inside: the old pipeline minified them away, and they would shift the heading text.
/** @type {HastElement} */
const linkIcon = {
  type: 'element',
  tagName: 'span',
  properties: { className: ['content-header-link'] },
  children: [
    {
      type: 'element',
      tagName: 'svg',
      properties: {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: '0 0 20 20',
        fill: 'currentColor',
        className: ['w-5', 'h-5', 'linkicon'],
      },
      children: [
        svgPath(
          'M12.232 4.232a2.5 2.5 0 0 1 3.536 3.536l-1.225 1.224a.75.75 0 0 0 1.061 1.06l1.224-1.224a4 4 0 0 0-5.656-5.656l-3 3a4 4 0 0 0 .225 5.865.75.75 0 0 0 .977-1.138 2.5 2.5 0 0 1-.142-3.667l3-3Z'
        ),
        svgPath(
          'M11.603 7.963a.75.75 0 0 0-.977 1.138 2.5 2.5 0 0 1 .142 3.667l-3 3a2.5 2.5 0 0 1-3.536-3.536l1.225-1.224a.75.75 0 0 0-1.061-1.06l-1.224 1.224a4 4 0 1 0 5.656 5.656l3-3a4 4 0 0 0-.225-5.865Z'
        ),
      ],
    },
  ],
}

/**
 * Same output as rehype-autolink-headings with `behavior: 'prepend'`: each heading with an id
 * gets `class="content-header"` and a leading `<a href="#id" aria-hidden tabindex=-1>` holding
 * the icon. Needs ids, so satteriHeadingIdsPlugin() must run before it (Astro's own copy runs
 * after user plugins).
 * @type {HastPlugin}
 */
const headingLinks = {
  name: 'heading-links',
  element: {
    filter: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
    visit(node, ctx) {
      const id = node.properties?.id
      if (typeof id !== 'string') return
      ctx.setProperty(node, 'className', ['content-header'])
      ctx.prependChild(node, {
        type: 'element',
        tagName: 'a',
        properties: { ariaHidden: 'true', tabIndex: -1, href: `#${id}` },
        children: [linkIcon],
      })
    },
  },
}

export default defineConfig({
  site: 'https://robertwtucker.com',
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory' },
  integrations: [mdx()],
  vite: { plugins: [tailwindcss(), servePagefindInDev] },
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Space Grotesk',
      cssVariable: '--font-space-grotesk',
      weights: ['300 700'],
      subsets: ['latin'],
      display: 'swap',
    },
  ],
  // Responsive srcset/sizes for astro:assets images, including Markdown images in posts.
  image: { layout: 'constrained' },
  markdown: {
    // Light and dark code themes. defaultColor: false emits only --shiki-light/--shiki-dark
    // variables (no inline colors); global.css picks the pair for the current mode.
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false },
    processor: satteri({
      mdastPlugins: [markdownImages],
      hastPlugins: [satteriHeadingIdsPlugin(), headingLinks],
    }),
  },
})
