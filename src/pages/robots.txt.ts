import type { APIRoute } from 'astro'
import { site } from '@/config/site'

// Same output as the old app/robots.ts.
export const GET: APIRoute = () =>
  new Response(
    `User-Agent: *\nAllow: /\n\nHost: ${site.siteUrl}\nSitemap: ${site.siteUrl}/sitemap.xml\n`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
  )
