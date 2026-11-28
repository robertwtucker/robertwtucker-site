import { getCollection, type CollectionEntry } from 'astro:content'
import { slug } from 'github-slugger'
import getReadingTime from 'reading-time'

export type Post = CollectionEntry<'blog'>

const isProd = import.meta.env.PROD

/** Drafts are hidden from lists, tags, feeds, and the sitemap in production only. */
export const isPublished = (post: Post) => !isProd || post.data.draft !== true

const sortByDateDesc = (posts: Post[]) =>
  posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())

/** Every post, drafts included, newest first. Use for building post pages. */
export async function getAllPosts(): Promise<Post[]> {
  return sortByDateDesc(await getCollection('blog'))
}

/** Posts visible in lists, tag pages, feeds, and the sitemap, newest first. */
export async function getPublishedPosts(): Promise<Post[]> {
  return sortByDateDesc(await getCollection('blog', isPublished))
}

export const readingTime = (post: Post) => getReadingTime(post.body ?? '').text

export const postUrl = (post: Post) => `/blog/${post.id}/`

/** Slugified tag → post count, same as the old Contentlayer `createTagCount`. */
export function getTagCounts(posts: Post[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const post of posts) {
    for (const tag of post.data.tags) {
      const key = slug(tag)
      counts[key] = (counts[key] ?? 0) + 1
    }
  }
  return counts
}

/** Posts carrying a tag, matched by slug (as in /tags/<slug>/). Keeps the input order. */
export const postsWithTag = (posts: Post[], tagSlug: string) =>
  posts.filter((post) => post.data.tags.some((tag) => slug(tag) === tagSlug))

/** 1-based page slice. */
export const pageSlice = <T>(items: T[], page: number, perPage: number) =>
  items.slice((page - 1) * perPage, page * perPage)

export const totalPages = (count: number, perPage: number) => Math.ceil(count / perPage)
