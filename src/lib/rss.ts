import rss from '@astrojs/rss'
import { site } from '@/config/site'
import type { Post } from '@/lib/posts'

/**
 * RSS 2.0 feed in the same shape as the old scripts/rss.mjs. Item guid/link stay
 * `${siteUrl}/blog/<slug>` with no trailing slash: changing a guid makes feed readers treat
 * every post as new. managingEditor/webMaster/author need an email address, which the site
 * doesn't publish, so they're omitted (the old feed rendered "undefined (Robert Tucker)").
 */
export function feedResponse(posts: Post[], selfPath: string) {
  const self = new URL(selfPath, site.siteUrl).href
  const lastBuildDate = posts[0]?.data.date.toUTCString()
  return rss({
    title: site.title,
    description: site.description,
    site: `${site.siteUrl}/blog`,
    trailingSlash: false,
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: [
      `<language>${site.language}</language>`,
      lastBuildDate && `<lastBuildDate>${lastBuildDate}</lastBuildDate>`,
      `<atom:link href="${self}" rel="self" type="application/rss+xml"/>`,
    ]
      .filter(Boolean)
      .join(''),
    items: posts.map((post) => ({
      title: post.data.title,
      link: `${site.siteUrl}/blog/${post.id}`,
      description: post.data.summary,
      pubDate: post.data.date,
      categories: post.data.tags,
    })),
  })
}
