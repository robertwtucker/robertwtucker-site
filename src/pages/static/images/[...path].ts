import type { APIRoute, GetStaticPaths } from 'astro'
import { readFile } from 'node:fs/promises'
import { imageFiles } from '@/lib/images'

// Publish the originals from src/assets/images/ at their old /static/images/ URLs, so og:image
// URLs (frontmatter `images`) and image links shared before the move keep working. The build writes
// plain files; `astro dev` only answers these URLs with a trailing slash (trailingSlash: 'always').
const dir = '/src/assets/images/'

export const getStaticPaths = (() =>
  Object.keys(imageFiles).map((file) => ({
    params: { path: file.slice(dir.length) },
  }))) satisfies GetStaticPaths

export const GET: APIRoute = async ({ params }) =>
  new Response(await readFile(`.${dir}${params.path}`))
