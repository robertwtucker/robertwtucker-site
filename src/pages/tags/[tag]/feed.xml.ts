import type { APIRoute, GetStaticPaths } from 'astro'
import { getPublishedPosts, getTagCounts, postsWithTag, type Post } from '@/lib/posts'
import { feedResponse } from '@/lib/rss'

// One feed per tag: published posts only, newest first (the old script included drafts and
// kept filename order).
export const getStaticPaths = (async () => {
  const posts = await getPublishedPosts()
  return Object.keys(getTagCounts(posts)).map((tag) => ({
    params: { tag },
    props: { posts: postsWithTag(posts, tag) },
  }))
}) satisfies GetStaticPaths

export const GET: APIRoute<{ posts: Post[] }> = ({ params, props }) =>
  feedResponse(props.posts, `/tags/${params.tag}/feed.xml`)
