import { site } from '@/config/site'

/**
 * Long-form date, e.g. "November 4, 2017". Frontmatter dates are UTC midnight, so format in
 * UTC: pliny's formatDate used the build machine's zone, which only matched in UTC (Vercel).
 */
export const formatDate = (date: Date, locale: string = site.locale) =>
  date.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
