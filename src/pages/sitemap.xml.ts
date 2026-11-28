import type { APIRoute } from 'astro'
import { site } from '@/config/site'
import { getPublishedPosts, getTagCounts, postUrl, postsWithTag } from '@/lib/posts'

// Custom endpoint so the URL stays /sitemap.xml (@astrojs/sitemap emits sitemap-index.xml).
// Trailing-slash URLs to match canonicals. Adds /about/, /speaking/, and tag pages, which the
// old sitemap left out.
export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts()
  const today = new Date().toISOString().split('T')[0]
  const url = (path: string) => new URL(path, site.siteUrl).href

  const entries: { loc: string; lastmod: string }[] = [
    ...['/', '/blog/', '/projects/', '/speaking/', '/about/', '/tags/'].map((path) => ({
      loc: url(path),
      lastmod: today,
    })),
    ...Object.keys(getTagCounts(posts)).map((tag) => ({
      loc: url(`/tags/${tag}/`),
      lastmod: postsWithTag(posts, tag)[0].data.date.toISOString(),
    })),
    ...posts.map((post) => ({
      loc: url(postUrl(post)),
      lastmod: (post.data.lastmod ?? post.data.date).toISOString(),
    })),
  ]

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map((e) => `<url>\n<loc>${e.loc}</loc>\n<lastmod>${e.lastmod}</lastmod>\n</url>`),
    '</urlset>',
  ].join('\n')

  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
