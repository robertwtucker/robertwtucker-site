interface ImportMetaEnv {
  readonly PUBLIC_UMAMI_ID?: string
  readonly PUBLIC_TELEMETRYDECK_APP_ID?: string
  /** Set by CI: `production` for pushes to master, `preview` otherwise; unset locally. */
  readonly PUBLIC_DEPLOY_ENV?: 'production' | 'preview'
  readonly PUBLIC_GISCUS_REPO?: string
  readonly PUBLIC_GISCUS_REPOSITORY_ID?: string
  readonly PUBLIC_GISCUS_CATEGORY?: string
  readonly PUBLIC_GISCUS_CATEGORY_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

type ThemeSetting = 'light' | 'dark' | 'system'

/** Defined by the inline theme init script in BaseHead.astro. */
interface Window {
  __setTheme(theme: ThemeSetting): void
  __getTheme(): ThemeSetting
}
