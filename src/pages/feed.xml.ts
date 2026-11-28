import type { APIRoute } from 'astro'
import { getPublishedPosts } from '@/lib/posts'
import { feedResponse } from '@/lib/rss'

export const GET: APIRoute = async () => feedResponse(await getPublishedPosts(), '/feed.xml')
