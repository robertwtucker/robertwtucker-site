const env = import.meta.env

/** Site-wide config and the single source of author identity. */
export const site = {
  title: 'Eclectic Developer',
  author: 'Robert Tucker',
  headerTitle: 'Robert Tucker',
  description: 'Notes on AI-native development for the technical middle.',
  language: 'en-us',
  locale: 'en-US',
  /** Theme used when a visitor has no saved choice: system, dark, or light. */
  theme: 'system' as 'system' | 'dark' | 'light',
  siteUrl: 'https://robertwtucker.com',
  socialBanner: '/static/images/site-feature-image.jpg',
  postsPerPage: 8,
  stickyNav: true,

  // Author social links (About page, footer)
  github: 'https://github.com/robertwtucker',
  linkedin: 'https://www.linkedin.com/in/robert-w-tucker',
  bluesky: 'https://bsky.app/profile/robertwtucker.com',
  x: 'https://x.com/robertwtucker',

  analytics: {
    umamiWebsiteId: env.PUBLIC_UMAMI_ID,
    umamiScriptSrc: 'https://cloud.umami.is/script.js',
    telemetryDeckAppId: env.PUBLIC_TELEMETRYDECK_APP_ID,
    /** Vercel exposes PUBLIC_VERCEL_ENV to Astro builds (was NEXT_PUBLIC_VERCEL_ENV). */
    telemetryDeckTestMode: env.PUBLIC_VERCEL_ENV !== 'production',
  },

  giscus: {
    repo: env.PUBLIC_GISCUS_REPO,
    repositoryId: env.PUBLIC_GISCUS_REPOSITORY_ID,
    category: env.PUBLIC_GISCUS_CATEGORY,
    categoryId: env.PUBLIC_GISCUS_CATEGORY_ID,
    mapping: 'title',
    reactions: '1',
    metadata: '0',
    theme: 'preferred_color_scheme',
    darkTheme: 'transparent_dark',
    lang: 'en',
  },
}
