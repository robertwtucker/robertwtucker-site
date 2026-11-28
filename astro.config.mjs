// @ts-check
import { defineConfig, fontProviders } from 'astro/config'
import mdx from '@astrojs/mdx'
import { rehypeHeadingIds, unified } from '@astrojs/markdown-remark'
import tailwindcss from '@tailwindcss/vite'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import { fromHtmlIsomorphic } from 'hast-util-from-html-isomorphic'

// heroicon mini link, prepended to each heading (styled by .content-header-link / .linkicon).
// No whitespace between tags: the old pipeline minified it away, and stray text nodes
// inside the inline <a>/<span> would shift the heading text.
const linkIcon = /** @type {import('hast').Element} */ (
  fromHtmlIsomorphic(
    '<span class="content-header-link">' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-5 h-5 linkicon">' +
      '<path d="M12.232 4.232a2.5 2.5 0 0 1 3.536 3.536l-1.225 1.224a.75.75 0 0 0 1.061 1.06l1.224-1.224a4 4 0 0 0-5.656-5.656l-3 3a4 4 0 0 0 .225 5.865.75.75 0 0 0 .977-1.138 2.5 2.5 0 0 1-.142-3.667l3-3Z" />' +
      '<path d="M11.603 7.963a.75.75 0 0 0-.977 1.138 2.5 2.5 0 0 1 .142 3.667l-3 3a2.5 2.5 0 0 1-3.536-3.536l1.225-1.224a.75.75 0 0 0-1.061-1.06l-1.224 1.224a4 4 0 1 0 5.656 5.656l3-3a4 4 0 0 0-.225-5.865Z" />' +
      '</svg></span>',
    { fragment: true }
  ).children[0]
)

export default defineConfig({
  site: 'https://robertwtucker.com',
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory' },
  integrations: [mdx()],
  vite: { plugins: [tailwindcss()] },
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
  markdown: {
    // The site's code blocks are dark in both themes today (Prism Night Owl), so one theme.
    shikiConfig: { theme: 'night-owl' },
    // Astro 7 defaults to the Sätteri processor; stay on unified for the rehype plugins.
    processor: unified({
      // GFM is on by default. Smart punctuation is not: the old pipeline didn't curl quotes.
      smartypants: false,
      rehypePlugins: [
        // Must run first: Astro adds heading IDs after user plugins otherwise,
        // leaving the autolinks without targets.
        rehypeHeadingIds,
        [
          rehypeAutolinkHeadings,
          {
            behavior: 'prepend',
            headingProperties: { className: ['content-header'] },
            content: linkIcon,
          },
        ],
      ],
    }),
  },
})
