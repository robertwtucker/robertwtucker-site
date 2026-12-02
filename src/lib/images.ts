import type { ImageMetadata } from 'astro'

// Post, banner, and project images live in src/assets/images/ so astro:assets can optimize them.
// Frontmatter `images` keeps the public /static/images/... URL: it's the post's stable og:image,
// and src/pages/static/images/[...path].ts still publishes the original file there.
export const imageFiles = import.meta.glob<ImageMetadata>('/src/assets/images/**/*', {
  eager: true,
  import: 'default',
})

/** The optimizable asset behind a /static/images/... URL. */
export function imageAsset(url: string): ImageMetadata {
  const asset = imageFiles[url.replace(/^\/static\/images\//, '/src/assets/images/')]
  if (!asset) throw new Error(`No file in src/assets/images/ for ${url}`)
  return asset
}
