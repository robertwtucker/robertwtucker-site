# Astro Migration Plan

Migrate robertwtucker.com from Next.js 16 + Contentlayer2 + Pliny to Astro (static output) + Tailwind v4, **without changing the site's look, URLs, or content**.

This plan is the handoff document for a Claude Code session. Work through the phases in order. Each phase ends with a checkpoint that must pass before moving on. Commit at the end of each phase.

---

## 0. Goals, non-goals, and decisions

### Goals

- Fully static site. No server code, no framework runtime shipped to the browser.
- Live reload of MDX, frontmatter, and tag changes in `pnpm dev`. This was the original pain point.
- Remove Contentlayer2, Pliny, Next.js, React, `next-themes`, and Base UI.
- Every existing public URL keeps working, with the same trailing-slash behavior.
- Visual parity with the current site in light and dark mode.

### Non-goals (do these later, separately)

- Moving hosting to AWS S3 + CloudFront. Stay on Vercel for this migration.
- Redesigning anything.
- Moving images into `src/assets` for Astro image optimization.

### Decisions already made

| Decision | Choice | Why |
| --- | --- | --- |
| UI framework for interactive bits | **None.** Plain `.astro` components plus small `<script>` tags | Header widgets appear on every page, so a React or Vue island would ship a runtime site-wide. |
| shadcn/ui | Port the *styling* only (Tailwind classes, CSS variables). Do not install `@astrojs/react`. | Only `button`/`sheet`/`dropdown-menu` are actually used, and native `<dialog>`/popover replace the interactive ones. |
| Newsletter | **Drop it.** Delete `app/api/newsletter/route.ts`, `NewsletterForm`, `BlogNewsletterForm`. | `siteMetadata.newsletter.provider` is unset, so none of it is live today. |
| Hosting during migration | Vercel (Astro preset, static output) | One migration at a time. Cutover is a framework-preset change. |
| Search | **Pagefind** (static index built after `astro build`) | Replaces kbar + `public/search.json` + Contentlayer `onSuccess`. |
| Authors | **Single author. No authors collection.** Identity (name, social links) lives in `src/config/site.ts`; the About page is a plain Markdown file. | Only one author exists, no post sets `authors`, and identity data is duplicated today (the About page links `twitter.com`, the footer links `x.com`). A guest author later is a ~5-line optional `author` field on the blog schema. |

### Defaults (confirmed 2026-11-27)

| Topic | Default | Alternative |
| --- | --- | --- |
| Syntax highlighting | Astro's built-in **Shiki** with dual light/dark themes. Drop `rehype-prism-plus` and `css/prism.css`. | Keep Prism: set `markdown.syntaxHighlight: false`, keep `rehype-prism-plus` and `css/prism.css`. |
| Content location | Move posts to `src/content/blog/` and the About text to `src/content/about.md` with `git mv` | Leave in `data/` and point the glob loader there. |
| Astro version | Latest stable 6.x. If 7.0 is stable when you start, use it and read its upgrade notes. | — |
| Unused MDX plugins | Drop KaTeX/`remark-math`, `rehype-citation`, `remark-github-blockquote-alert`, and pliny `remarkCodeTitles`. No post uses them (verified). | Keep any you plan to use soon. |

### Astro defaults overridden for parity (revisit after Phase 9)

Astro 7 (not 6) is in use. Where its defaults would change the site's output, the migration overrides them for parity. Each override is a GitHub issue to revisit after the post-migration comparison. **Any new override gets an issue and a line here.**

- ~~#317: unified pipeline instead of Sätteri (keeps `rehype-autolink-headings` markup)~~ Resolved: on Sätteri, with an in-repo plugin reproducing the heading markup
- ~~#318: smart punctuation off (old pipeline didn't curl quotes or convert dashes)~~ Resolved: on (Astro default)
- ~~#319: single Shiki `night-owl` theme instead of dual light/dark (code blocks are dark in both modes today)~~ Resolved: dual `github-light` / `github-dark`

---

## 1. Inventory of the current site

### Content (verified)

- 22 posts in `data/blog/*.mdx`, flat (no nested folders). 1 author in `data/authors/default.mdx`; its body is plain Markdown (no JSX), so it can become a `.md` file.
- Frontmatter actually used: `title`, `date`, `tags`, `draft`, `summary`, `images` (3 posts), `lastmod` (2 posts). Schema also allows `authors`, `layout`, `bibliography`, and `canonicalUrl`. Nothing uses them. Drop `authors` (see the Authors decision) and `bibliography` (citations are dropped). Keep `layout` and `canonicalUrl` as optional fields.
- No posts currently have `draft: true`.
- MDX components used in posts: `<TOCInline toc={props.toc} exclude="Overview" toHeading={3} asDisclosure />` (`kafka2scaler.mdx`, `scaler2kafka.mdx`) and `<YouTube>` (1 post). No `import`/`export` statements in MDX.
- Markdown images reference `/static/images/...` in `public/`.
- Code fences: `bash`, `javascript`, `json`, `xml`, `yaml`. No `lang:title` code titles.

### Routes to preserve (all with trailing slash; `trailingSlash: true` today)

| URL | Current source | Astro page |
| --- | --- | --- |
| `/` | `app/page.tsx` + `app/Main.tsx` | `src/pages/index.astro` |
| `/blog/` | `app/blog/page.tsx` (featured + `postsPerPage - 1`) | `src/pages/blog/index.astro` |
| `/blog/page/[n]/` | `app/blog/page/[page]/page.tsx` | `src/pages/blog/page/[page].astro` |
| `/blog/[slug]/` | `app/blog/[...slug]/page.tsx` | `src/pages/blog/[...slug].astro` |
| `/tags/` | `app/tags/page.tsx` | `src/pages/tags/index.astro` |
| `/tags/[tag]/` | `app/tags/[tag]/page.tsx` | `src/pages/tags/[tag]/index.astro` |
| `/tags/[tag]/page/[n]/` | `app/tags/[tag]/page/[page]/page.tsx` | `src/pages/tags/[tag]/page/[page].astro` |
| `/about/` | `app/about/page.tsx` (renders author MDX) | `src/pages/about.astro` (imports `src/content/about.md`) |
| `/projects/` | `app/projects/page.tsx` | `src/pages/projects.astro` |
| `/speaking/` | `app/speaking/page.tsx` | `src/pages/speaking.astro` |
| 404 | `app/not-found.tsx` | `src/pages/404.astro` |
| `/feed.xml` | `scripts/rss.mjs` (postbuild) | `src/pages/feed.xml.ts` |
| `/tags/[tag]/feed.xml` | `scripts/rss.mjs` (postbuild) | `src/pages/tags/[tag]/feed.xml.ts` |
| `/sitemap.xml` | `app/sitemap.ts` | `src/pages/sitemap.xml.ts` (custom, see Phase 6) |
| `/robots.txt` | `app/robots.ts` | `src/pages/robots.txt.ts` |
| `/static/**` | `public/static/` | unchanged |

Tag slugs come from `github-slugger`'s `slug(tag)`. Keep using it so `/tags/<slug>/` URLs don't change.

### Behaviors to preserve

- **Drafts:**
  - In production, drafts are excluded from lists, tag counts, feeds, and the sitemap. Their pages are still built and reachable by direct link.
  - In dev, drafts are shown everywhere with `DraftPill`.
- **Dates:** production (built on Vercel in UTC) shows frontmatter dates correctly, e.g. `finovate-2017` = November 4, 2017. Pliny's `formatDate` used the build machine's time zone, so a local build in US Central shows every date one day early. `src/lib/format.ts` formats in UTC to match production. The baseline screenshots were re-taken in Phase 4 from a `TZ=UTC pnpm build` of `master` (`f3c08fb`), so their dates match production. To serve that baseline again: `git worktree add --detach <dir> master`, then `pnpm install && TZ=UTC pnpm build && pnpm exec next start` in it.
- **Prev/next on a post:** based on the sorted list of *published* posts.
- **Blog index pagination quirk:**
  - Page 1 (`/blog/`) shows the featured post plus 7 others. `/blog/page/2/` starts at index 8.
  - `/blog/page/1/` is also generated today. Keep generating it, or redirect it to `/blog/`.
- **Home page:** hero, then the "Latest" featured post (`components/FeaturedPost.tsx`), then 4 more posts (`MAX_DISPLAY = 5`), then an "All Posts" link.
- **Post page:**
  - Header with a banner variant when `images[0]` exists (`PostHeader`).
  - Body in `prose dark:prose-invert`.
  - Footer with share buttons, a "Load Comments" button for Giscus, and prev/next links.
  - Scroll-to-top / scroll-to-comment floating buttons.
  - JSON-LD `BlogPosting` with an author array. It becomes a single `Person` from `site.author`.
- **Code blocks:** Pliny's `Pre` adds a copy-to-clipboard button. Keep that.
- **Headings:** `rehype-autolink-headings` prepends the link icon (`.content-header`, `.linkicon` in `css/tailwind.css`).
- **Theme:** light/dark/system, stored in `localStorage` key `theme` (the `next-themes` default). Keep the same key and values so returning visitors keep their choice. The `dark` class goes on `<html>`.
- **Analytics:** Umami (production only), plus TelemetryDeck (production only, test mode when `VERCEL_ENV !== 'production'`).
- **Security headers** from `next.config.js`: CSP, Referrer-Policy, X-Frame-Options, X-Content-Type-Options, X-DNS-Prefetch-Control, HSTS, Permissions-Policy.
- **SEO metadata:**
  - Title template `%s | Eclectic Developer`, OG and Twitter cards, canonical URL, robots directives.
  - RSS `<link rel="alternate">` on every page, plus a per-tag feed link on tag pages.

### Pliny usage to replace

| Pliny import | Used in | Replacement |
| --- | --- | --- |
| `pliny/utils/contentlayer` (`sortPosts`, `allCoreContent`, `coreContent`, `CoreContent`) | pages, layouts, `FeaturedPost` | `src/lib/posts.ts` helpers + `CollectionEntry<'blog'>` type |
| `pliny/utils/formatDate` | `Main.tsx`, `FeaturedPost.tsx` | `formatDate()` in `src/lib/format.ts` (`toLocaleDateString(locale, { year, month: 'long', day })`) |
| `pliny/utils/htmlEscaper` | `rss.mjs` | Not needed. `@astrojs/rss` escapes for you. |
| `pliny/mdx-components` (`MDXLayoutRenderer`) | post page, about page | `const { Content, headings } = await render(entry)` |
| `pliny/mdx-plugins` (`remarkExtractFrontmatter`, `remarkCodeTitles`, `remarkImgToJsx`, `extractTocHeadings`) | `contentlayer.config.ts` | Drop all. Astro parses frontmatter, `render()` returns headings, and plain `<img>` is fine for `public/` images. |
| `pliny/ui/TOCInline` | MDX | `src/components/mdx/TOCInline.astro` |
| `pliny/ui/Pre` | MDX | `src/components/mdx/Pre.astro` (wrapper + copy button script) |
| `pliny/ui/NewsletterForm`, `BlogNewsletterForm`, `pliny/newsletter` | home, MDX map, API route | Delete |
| `pliny/search` (`SearchProvider`, `KBarButton`, `AlgoliaButton`), `pliny/search/algolia.css` | layout, `SearchButton` | Pagefind (Phase 6) |
| `pliny/analytics` | layout | `<script>` tags in `BaseHead.astro` |
| `pliny/comments` | `Comments.tsx` | `Comments.astro` (Giscus script, loaded on click) |

### Component port map

| Current | New | Notes |
| --- | --- | --- |
| `app/layout.tsx`, `app/seo.tsx` | `src/layouts/BaseLayout.astro` + `src/components/BaseHead.astro` | Fonts, favicons, meta, theme init script, analytics |
| `app/theme-providers.tsx` | (gone) | Inline theme script in `BaseHead` |
| `Header.tsx` | `Header.astro` | Active link from `Astro.url.pathname` (no `usePathname`) |
| `ThemeSwitch.tsx` + `ui/dropdown-menu.tsx` | `ThemeSwitch.astro` | Button + popover (`popover` attribute) with Light/Dark/System. Same icons. |
| `MobileNav.tsx` + `ui/sheet.tsx` | `MobileNav.astro` | `<dialog>` full-screen panel. Same classes. |
| `SearchButton.tsx` | `Search.astro` | Opens the Pagefind modal. Keep the ⌘K / Ctrl+K shortcut. |
| `Footer.tsx`, `social-icons/*` | `Footer.astro`, `SocialIcon.astro` + `icons/*.svg` or inline SVG | Replace the "Tailwind Nextjs Theme" credit (optional) |
| `Link.tsx` | `Link.astro` | Internal: plain `<a>`. External: `target="_blank" rel="noopener noreferrer"`. Same `break-words` class. |
| `Image.tsx` | (gone) | Plain `<img>` for `public/` paths. Prefix `import.meta.env.BASE_URL` only if `BASE_PATH` is still needed (it isn't on Vercel). |
| `Tag.tsx`, `Hero.tsx`, `Card.tsx`, `PageTitle.tsx`, `SectionContainer.tsx`, `TableWrapper.tsx`, `YouTube.tsx` | `.astro` equivalents | 1:1 markup |
| `components/FeaturedPost.tsx` (home "Latest") | `HomeFeatured.astro` | Two different featured designs exist. Rename to make that clear. |
| `components/list/FeaturedPost.tsx`, `PostListCard.tsx`, `ListPagination.tsx` | `src/components/list/*.astro` | Pagination gets `basePath` as a prop instead of `usePathname()` |
| `components/post/*` (`PostHeader`, `PostFooter`, `PrevNextLinks`, `DraftPill`, `ShareButtons`) | `src/components/post/*.astro` | `ShareButtons`: links stay as links. The copy button gets a small script. |
| `ScrollTopAndComment.tsx` | `ScrollTopAndComment.astro` | Small script toggling visibility on scroll |
| `Comments.tsx` | `Comments.astro` | Button injects the Giscus `<script>` with the `data-*` attrs from site config. Sync the Giscus theme with dark mode via `postMessage` if desired. |
| `TelemetryDeck.tsx` | inline script in `BaseHead` | Static site = full page loads, so a one-shot POST per page load (or their Web SDK script) is enough. Drop the pathname-change logic. |
| `layouts/PostLayout.tsx`, `PostListLayout.tsx` | `src/layouts/*.astro` | 1:1. `PostLayout` takes the author name from `site.author`, not an author lookup. |
| `layouts/AuthorLayout.tsx` | `src/layouts/AboutLayout.astro` | Renamed. Name and social links come from `site.ts`; avatar, occupation, and company come from `about.md` frontmatter. |

**Dead code — don't port:**
- `components/LayoutWrapper.tsx`
- `components/ui/badge.tsx`, `components/ui/card.tsx`
- `PageTitle` import in the post page (imported but never rendered)
- `app/tag-data.json`, `public/search.json`, `public/feed.xml`, `public/tags/**` (all generated)
- `public/static/CNAME`, root `CNAME`

---

## 2. Target project layout

```
astro.config.mjs
src/
  content.config.ts          # blog collection (Zod schema)
  content/
    blog/*.mdx               # git mv from data/blog
    about.md                 # git mv from data/authors/default.mdx (not a collection; imported directly)
  config/
    site.ts                  # from data/siteMetadata.js (typed, no pliny type)
    nav.ts                   # from data/headerNavLinks.ts
  data/
    projects.ts              # from data/projectsData.ts
    talks.ts                 # from data/talksData.ts
  lib/
    posts.ts                 # getPosts, sortPosts, isPublished, tagCounts, paginate helpers, readingTime
    format.ts                # formatDate
    utils.ts                 # cn() (keep if cva/tailwind-merge remain)
  layouts/
    BaseLayout.astro
    PostLayout.astro
    PostListLayout.astro
    AboutLayout.astro
  components/
    BaseHead.astro Header.astro Footer.astro ThemeSwitch.astro MobileNav.astro Search.astro
    Link.astro Tag.astro Hero.astro Card.astro SectionContainer.astro SocialIcon.astro
    HomeFeatured.astro ScrollTopAndComment.astro Comments.astro
    list/  FeaturedPost.astro PostListCard.astro ListPagination.astro
    post/  PostHeader.astro PostFooter.astro PrevNextLinks.astro DraftPill.astro ShareButtons.astro
    mdx/   TOCInline.astro YouTube.astro Pre.astro TableWrapper.astro
  pages/   (see route table)
  styles/
    global.css               # from css/tailwind.css
public/                      # unchanged (static/, favicons, images)
```

Use `git mv` for every content and data file so post history is preserved.

---

## 3. Phases

### Phase 0: Baseline (before touching anything)

1. Create the branch `astro-migration`.
2. Confirm Node ≥ 22.12 locally. Astro 6 requires Node 22.12+, and CI already uses 24.
3. Build the current site (`pnpm build`) and capture a **route manifest**. List every HTML route plus `feed.xml`, the tag feeds, `sitemap.xml`, and `robots.txt`. Save it as `docs/migration/baseline-routes.txt`.
4. Save the current `sitemap.xml` and `feed.xml` to `docs/migration/` for diffing later.
5. Take screenshots of these pages in light **and** dark, at desktop and mobile widths: home, `/blog/`, `/blog/page/2/`, one post with a banner image, one post without, `kafka2scaler` (TOC), the YouTube post, `/tags/`, one tag page, `/about/`, `/projects/`, `/speaking/`, and 404. Use Playwright if available. Save them to `docs/migration/baseline/` (gitignored if large).

**Checkpoint:** you have the baseline manifest, feeds, and screenshots.

### Phase 1: Scaffold Astro in place

1. Add the dependencies:
   - `astro`, `@astrojs/mdx`, `@astrojs/rss`, `@astrojs/check`
   - `tailwindcss`, `@tailwindcss/vite`, `@tailwindcss/typography`
   - `github-slugger`, `reading-time`, `rehype-autolink-headings`, `remark-gfm`, `hast-util-from-html-isomorphic`
   - `pagefind` (or `astro-pagefind`)
   - Dev: `prettier-plugin-astro`, `eslint-plugin-astro`
2. Write `astro.config.mjs`:
   - `site: 'https://robertwtucker.com'`, `trailingSlash: 'always'`, `output: 'static'`, `build.format: 'directory'`.
   - `integrations: [mdx()]`, `vite: { plugins: [tailwindcss()] }`.
   - Fonts API: Space Grotesk from Google, exposed as `--font-space-grotesk`, so the existing `--font-sans` in CSS keeps working.
   - `markdown.remarkPlugins: [remarkGfm]`.
   - `markdown.rehypePlugins`: put **`rehypeHeadingIds` from `@astrojs/markdown-remark` first**, then `rehypeAutolinkHeadings` with the same options and `icon` as `contentlayer.config.ts`. Astro adds heading IDs *after* user rehype plugins unless you include `rehypeHeadingIds` explicitly, so without this the autolinks have no targets.
   - `markdown.shikiConfig: { themes: { light: '…', dark: '…' } }` per the syntax-highlighting decision. Add the CSS that switches Shiki themes under `.dark`.
3. Move `css/tailwind.css` to `src/styles/global.css` and update it:
   - Remove `@source '../node_modules/pliny'`.
   - Remove `@plugin '@tailwindcss/forms'` (only the newsletter form needed it).
   - Remove `@import "shadcn/tailwind.css"` and `@import "tw-animate-css"` **after** copying any rules the remaining markup still needs. Check which utilities those files provided that are used outside `components/ui/*`.
   - Keep `@custom-variant dark (&:where(.dark, .dark *))`, both `@theme` blocks, and the base layer.
   - Remove `remark-github-blockquote-alert/alert.css` and `katex.css` imports (unused). Remove `prism.css` if you're on Shiki.
4. `tsconfig.json`:
   - Extend `astro/tsconfigs/base`. Add `strictNullChecks: true` to match today.
   - Paths: `@/components/*`, `@/layouts/*`, `@/lib/*`, `@/config/*`, `@/data/*`, `@/styles/*` → `src/...`.
5. `package.json` scripts:

   ```json
   "dev": "astro dev",
   "build": "astro check && astro build && pagefind --site dist",
   "preview": "astro preview",
   "typecheck": "astro check",
   "lint": "eslint --fix src",
   "prepare": "husky"
   ```

6. Add a placeholder `src/pages/index.astro` using `BaseLayout` with "hello".

**Checkpoint:** `pnpm dev` serves the placeholder with Space Grotesk and Tailwind styles applied. The Next app can stay in the tree until Phase 8, but it no longer has to build.

### Phase 2: Content collections

1. Run `git mv data/blog src/content/blog` and `git mv data/authors/default.mdx src/content/about.md`.
2. Write `src/content.config.ts`:

   ```ts
   import { defineCollection, z } from 'astro:content'
   import { glob } from 'astro/loaders'

   const blog = defineCollection({
     loader: glob({ pattern: '**/*.mdx', base: './src/content/blog' }),
     schema: z.object({
       title: z.string(),
       date: z.coerce.date(),
       tags: z.array(z.string()).default([]),
       lastmod: z.coerce.date().optional(),
       draft: z.boolean().optional(),
       summary: z.string().optional(),
       images: z.union([z.string(), z.array(z.string())]).optional(),
       layout: z.string().optional(),
       canonicalUrl: z.string().url().optional(),
     }),
   })

   export const collections = { blog }
   ```

   Check the Zod import path against the Astro version you install. Astro 6 uses Zod 4 and may prefer `astro/zod`.

3. Write `src/lib/posts.ts`:
   - `const isProd = import.meta.env.PROD`
   - `isPublished(entry)`: `!isProd || entry.data.draft !== true`
   - `getAllPosts()`: every entry, sorted by `date` desc. Used for building post pages, so drafts stay reachable.
   - `getPublishedPosts()`: filtered by `isPublished`. Used for lists, tags, feeds, and the sitemap.
   - `readingTime(entry)`: `readingTime(entry.body ?? '').text`
   - `getTagCounts(posts)`: `Record<slugifiedTag, number>`, the same logic as `createTagCount` in `contentlayer.config.ts`.
   - `postUrl(entry)`: `/blog/${entry.id}/`
   - Pagination helpers: `pageSlice(posts, page, perPage)` and `totalPages`.
   - Confirm that `entry.id` equals the current slug (the filename without `.mdx`) for all 22 posts.
4. Move `data/siteMetadata.js` to `src/config/site.ts` as a typed object.
   - Drop the dead keys (newsletter, algolia, plausible, and the other commented-out keys).
   - Make it the **single source of author identity**: `author` (name), and the social links `github`, `linkedin`, `bluesky`, and `x`. Drop the `twitter` URL from the old author frontmatter; `x` replaces it.
   - Add `email` if you want the footer mail icon and the RSS `managingEditor`/`webMaster` fields. Otherwise omit those RSS fields (see §4).
   - Rename env vars to Astro's convention. In Vercel, **add** the new names (all environments) alongside the old ones; don't rename in place, or the Next site on `master` loses them on its next deploy. Delete the old names after cutover (Phase 10).
     - `NEXT_UMAMI_ID` → `PUBLIC_UMAMI_ID`
     - `NEXT_PUBLIC_GISCUS_*` → `PUBLIC_GISCUS_*`
     - `NEXT_PUBLIC_TELEMETRYDECK_APP_ID` → `PUBLIC_TELEMETRYDECK_APP_ID`
   - Read the env vars with `import.meta.env.PUBLIC_*`. For TelemetryDeck test mode, read `PUBLIC_VERCEL_ENV`, the system variable Vercel exposes to Astro builds (the Next site uses `NEXT_PUBLIC_VERCEL_ENV`).
5. `git mv` `data/headerNavLinks.ts`, `projectsData.ts`, and `talksData.ts` into `src/config/` and `src/data/`.
6. Trim `src/content/about.md` frontmatter to page-specific fields only: `avatar`, `occupation`, `company`. Remove `name` and the social links, which now come from `site.ts`.

**Checkpoint:** a throwaway page that lists every post title, date, reading time, and tag count renders in dev. Editing a post's frontmatter updates it live **without a restart**. This is the original bug, now fixed.

### Phase 3: Layout shell

1. `BaseHead.astro`:
   - `<title>` with the template, description, canonical (`new URL(Astro.url.pathname, Astro.site)`), OG/Twitter tags (props: `title`, `description`, `image`, `type`, `publishedTime`, `modifiedTime`; article author is always `site.author`), and robots meta matching `app/layout.tsx`.
   - Favicons, manifest, mask-icon, the `theme-color` metas, the RSS alternate link, and an optional extra alternate for tag feeds.
   - **Theme init script** (inline, blocking, first thing in `<head>`):
     - Read `localStorage.theme`.
     - If it's `dark`, or it's `system`/unset and `prefers-color-scheme: dark` matches, add `class="dark"` to `<html>`.
     - Listen for system changes when the setting is `system`.
   - Analytics (production only): Umami `<script defer src="https://cloud.umami.is/script.js" data-website-id=…>`, and TelemetryDeck as a one-shot.
2. `BaseLayout.astro`:
   - `<html lang="en-us" class="scroll-smooth">`.
   - The same `<body>` classes as today.
   - `SectionContainer` > `Header` + `<main class="mb-auto">` + `Footer`.
3. `Header.astro`:
   - Port the markup.
   - Active state: `normalizedPath === href || normalizedPath.startsWith(href + '/')`, using `Astro.url.pathname`.
   - Avatar is a plain `<img width="36" height="36">`.
4. `ThemeSwitch.astro`:
   - A trigger button with sun/moon icons. The icon is chosen by CSS from the `.dark` class, so nothing flashes.
   - A popover menu (`popover` attribute plus `popovertarget`) with three `role="menuitemradio"` items.
   - The script sets `localStorage.theme`, toggles the `dark` class, and closes the popover.
   - Match the existing highlighted-item styles.
5. `MobileNav.astro`:
   - `<dialog>` with the existing panel classes (`bg-white/95 dark:bg-gray-950/98`, full width).
   - The hamburger button calls `showModal()`. The close button and nav links call `close()`.
   - Add a slide-in transition with CSS only if the current sheet animates and you want to keep that.
6. `Footer.astro` and `SocialIcon.astro`.

**Checkpoint:** the shell matches the baseline screenshots in light/dark/system at desktop and mobile widths. The theme persists across reloads with no flash. Mobile nav opens and closes, and Esc closes it.

### Phase 4: List and static pages

Port these in order. Each one should match its baseline screenshot.

1. `index.astro`: `Hero`, `HomeFeatured` (posts[0]), the next 4 posts, and "All Posts" when there are more than 5. Note that it links to `/blog/${slug}/` with a trailing slash.
2. `blog/index.astro`, `blog/page/[page].astro`: keep the pagination quirk from §1. `getStaticPaths` generates pages `1..totalPages`, computed from **published** posts. The current code computes `totalPages` from `allBlogs`, drafts included, in `generateStaticParams`. Use published posts consistently.
3. `ListPagination.astro`: pass `basePath` (`blog` or `tags/<tag>`) as a prop.
4. `tags/index.astro`, `tags/[tag]/index.astro`, `tags/[tag]/page/[page].astro`. Tag title formatting: `tag.split(' ').join('-').toUpperCase()`.
5. `about.astro`: `import { Content, frontmatter } from '../content/about.md'`, and render `<Content />` inside `AboutLayout`. Pass `frontmatter` for avatar, occupation, and company; the layout reads the name and social links from `site.ts`. Check that editing `about.md` live-reloads in dev.
6. `projects.astro`, `speaking.astro`, `404.astro`.

**Checkpoint:** every list and static route from the baseline manifest exists in `astro build` output and matches visually.

### Phase 5: Post pages and MDX

1. `blog/[...slug].astro`:
   - `getStaticPaths` over `getAllPosts()`, drafts included.
   - Compute `prev`/`next` from `getPublishedPosts()`:
     - `prev = sorted[index + 1]`, `next = sorted[index - 1]`, same as today.
     - If the current post is a draft that isn't in the published list, show no prev/next.
   - `const { Content, headings } = await render(post)`.
   - Map `headings` to the TOC shape that `TOCInline` expects. Pliny's shape is `{ value, url: '#'+slug, depth }`.
   - Render `<Content components={mdxComponents} toc={toc} />`. MDX reads `props.toc`, so the two posts using `<TOCInline toc={props.toc} … />` work **unchanged**.
   - JSON-LD `BlogPosting`: build it from frontmatter (headline, datePublished, dateModified, description, image or `socialBanner`, url, and `author: { '@type': 'Person', name: site.author, url: site.siteUrl }`). It replaces the Contentlayer `structuredData` computed field and the author lookups in the old post page.
   - Pass the OG/Twitter props to `BaseHead`. Images follow the same rule as today: absolute URL when `http` is in the path, otherwise `siteUrl + path`.
2. `mdxComponents` map:
   - `a: Link`, `table: TableWrapper`, `pre: Pre`, `TOCInline`, `YouTube`.
   - `Image` is used by no post, so leave it out.
   - Posts don't import components; Astro's `components` prop on `<Content>` provides them.
3. `TOCInline.astro`:
   - Support the props in use: `toc`, `exclude` (string or string[]), `toHeading`, `asDisclosure` (render inside `<details><summary>Table of Contents</summary>…</details>`).
   - Also support `fromHeading`, `indentDepth`, and `ulClassName` if cheap. Match Pliny's nested list output.
4. `Pre.astro`:
   - Wraps `<pre>` in a `relative` container with a copy button (an inline script that copies `pre.innerText`).
   - Match Pliny's button position and icon.
5. `PostLayout.astro` and the post components: `PostHeader` (banner variant), `PostFooter`, `ShareButtons`, `Comments`, `PrevNextLinks`, `DraftPill`, `ScrollTopAndComment`.
6. Heading autolinks: check that the `.content-header` / `.linkicon` styling renders identically and the anchor IDs match the current site. Both use github-slugger, so they should.

**Checkpoint:**
- Every post URL from the baseline renders.
- `kafka2scaler` shows the TOC disclosure without the "Overview" heading.
- The YouTube embed works.
- Code blocks are highlighted and have a working copy button.
- Comments load on click.
- Share links are correct.
- Banner posts match their screenshots.
- Prev/next order matches the old site.

### Phase 6: Feeds, sitemap, robots, search

1. **`src/pages/feed.xml.ts`** with `@astrojs/rss`:
   - Published posts, sorted. Items: guid/link `${site}/blog/${id}`, title, description (summary), pubDate, and tags as categories. Include the item `author` only if `site.email` is set; RSS requires the `email (Name)` form.
   - Keep the channel title, description, language, and the `atom:link` self reference. Include `managingEditor`/`webMaster` only if `site.email` is set. `@astrojs/rss` supports `xmlns` and `customData` for those.
   - Diff it against the baseline `feed.xml`. Items should match. Whitespace can differ.
2. **`src/pages/tags/[tag]/feed.xml.ts`**: one feed per tag. **Fix:** the current `rss.mjs` includes drafts in tag feeds. Filter to published posts.
3. **`src/pages/sitemap.xml.ts`**: a custom endpoint, so the URL stays `/sitemap.xml`. `@astrojs/sitemap` would emit `sitemap-index.xml` instead.
   - Include static routes plus published posts with `lastmod`.
   - **Fix:** the current sitemap omits `/about/`, `/speaking/`, and the tag pages. Add them.
   - Use trailing-slash URLs to match canonicals.
4. **`src/pages/robots.txt.ts`**: allow all, plus `Sitemap: https://robertwtucker.com/sitemap.xml` and `Host`.
5. **Search with Pagefind:**
   - `pagefind --site dist` runs as part of `build` (Phase 1 script), or use `astro-pagefind`.
   - Add `data-pagefind-body` to the post `<article>`, so only post content is indexed, and the title as `data-pagefind-meta="title"`.
   - `Search.astro`: the header button opens a `<dialog>` containing Pagefind's UI. Wire ⌘K / Ctrl+K. Style it with Pagefind's CSS variables to match the theme in light and dark.
   - Dev note: the index only exists after a build. `astro dev` serves the last-built `dist/pagefind/` (a small Vite middleware in `astro.config.mjs`), so run `pnpm build` once and dev search works, with results from that build. Document this in `CLAUDE.md`.

**Checkpoint:** `/feed.xml` and a sample tag feed pass a feed validator. `/sitemap.xml` includes every published route. Search finds posts by title and body text in preview.

### Phase 7: Hosting config (Vercel)

1. Add `vercel.json`:
   - `"trailingSlash": true`.
   - A `headers` block for `source: "/(.*)"` carrying the same security headers as `next.config.js`.
   - Tighten the CSP now that it's static:
     - Drop `'unsafe-eval'` unless something breaks.
     - Add the Pagefind needs (`'wasm-unsafe-eval'` for its WASM). Its Component UI also runs a same-origin Web Worker (`/pagefind/pagefind-worker.js`), covered by `script-src 'self'` unless a stricter `worker-src` is added. Fonts are now self-hosted under `/_astro/fonts/` (`font-src 'self'` already covers them).
     - Keep `giscus.app` and `cloud.umami.is`, and add `nom.telemetrydeck.com` to `connect-src` if `connect-src` is narrowed from `*`.
     - Also allow `giscus.app` in `style-src`: Giscus's `client.js` injects `https://giscus.app/default.css` into the page (the old `@giscus/react` web component didn't).
   - Alternative: Astro 6's built-in CSP API (`security.csp`) hashes inline scripts and is portable to S3/CloudFront later. HSTS, X-Frame-Options, and the other headers still need `vercel.json` or the CDN.
2. Framework and build settings go in `vercel.json` on the branch (`"framework": "astro"`, `"buildCommand": "pnpm build"`, `"outputDirectory": "dist"`), **not** the dashboard: the dashboard preset is project-wide, so changing it before merge would break `master`'s Next builds.
3. In the Vercel dashboard (manual; Robert does this):
   - Add the `PUBLIC_*` env vars alongside the old ones (Phase 2.4). Scope `PUBLIC_UMAMI_ID` to Production only (Umami has no test mode); TelemetryDeck and Giscus to all environments.
   - Astro 7.4 needs Node ≥ 22.23.4 (CI uses 24). If the preview build fails on the Node version, set the project's Node.js version to 24.x.
   - Confirm the preview deployment of the branch works before merging.

**Checkpoint:** the Vercel preview deploy serves every baseline route with a 200, the headers are present (check with `curl -I`), and nothing reports CSP violations in the console.

### Phase 8: Remove Next, Contentlayer, Pliny, and React

1. Delete:
   - `app/`, `components/` (old), `layouts/` (old), `lib/` (old), `css/`, `scripts/`
   - `next.config.js`, `next-env.d.ts`, `contentlayer.config.ts`, `.contentlayer/`, `.next/`
   - `jsconfig.json`, `components.json`, `postcss.config.js` (Tailwind now runs through Vite), `tsconfig.tsbuildinfo`
   - `CNAME`, `public/static/CNAME`
   - The generated `public/search.json`, `public/feed.xml`, `public/tags/`
   - The empty `data/` directory
2. Remove these dependencies:
   - Next, React, and Contentlayer: `next`, `react`, `react-dom`, `@next/bundle-analyzer`, `eslint-config-next`, `contentlayer2`, `next-contentlayer2`
   - Pliny and UI libraries: `pliny`, `next-themes`, `@base-ui/react`, `shadcn`, `tw-animate-css`, `@svgr/webpack`, `lucide-react` (unless icons from it are still used; check)
   - Unused and replaced markdown/util packages: `gray-matter`, `remark`, `unist-util-visit`, `esbuild` (direct dep), `cross-env`, `@tailwindcss/forms`, `@tailwindcss/postcss`, `postcss`, `@types/mdx`
   - Unused MDX plugins: `katex`, `rehype-katex`, `rehype-katex-notranslate`, `remark-math`, `rehype-citation`, `remark-github-blockquote-alert`, `rehype-preset-minify`, `rehype-slug`, `rehype-prism-plus` (if on Shiki)
   - Keep `class-variance-authority`, `clsx`, and `tailwind-merge` only if the ported components still use `cn()`/`cva`.
3. Prune the `pnpm.overrides` entries that no longer apply. Run `pnpm why <pkg>` for each, and keep only the ones still resolving. Update `pnpm-workspace.yaml` `onlyBuiltDependencies` (drop `contentlayer2`, and `@tailwindcss/oxide` if not needed by `@tailwindcss/vite`; it likely still is).
4. ESLint flat config: drop the Next configs and add `eslint-plugin-astro`. Prettier: add `prettier-plugin-astro` before `prettier-plugin-tailwindcss`. lint-staged: add `*.astro`, and drop the duplicate Prettier run on files ESLint already formats. (Done, then Husky and lint-staged were removed entirely: no pre-commit hook was ever installed, and they came from the template.)
5. `.gitignore`: add `dist/` and `.astro/`. Remove the Next, Contentlayer, `public/search.json`, and RSS entries that no longer apply.
6. CI (`.github/workflows/ci.yaml`): steps become `pnpm install` → `pnpm typecheck` (`astro check`) → `pnpm build`. Check `dependabot.yml` for Next-specific groups and update them.
7. Update `CLAUDE.md` (commands, architecture, content pipeline, Pagefind dev note) and `README.md` (built with Astro).

**Checkpoint:** a clean `pnpm install && pnpm build` passes with no Next, React, Contentlayer, or Pliny packages in `pnpm ls`. `dist/` contains no React runtime.

### Phase 9: Verification

1. **Route parity:** generate a manifest from `dist/` and diff it against `docs/migration/baseline-routes.txt`. Every baseline route must exist. New routes (for example, new sitemap entries) are fine.
2. **Visual parity:** re-take every baseline screenshot and compare them side by side in light and dark, at desktop and mobile widths.
3. **Links:** run a link checker over `pnpm preview`, covering internal links, anchors, and images.
4. **Feeds and SEO:**
   - Validate the RSS feeds.
   - View source on one post: check the canonical, OG image URL, and JSON-LD (validate with Google's Rich Results test).
5. **Performance:** run Lighthouse on home and one post. Expect equal or better scores, and near-zero JS on the home page.
6. **Dev loop (the original bug):**
   - With `pnpm dev` running, edit a post's body, then its `tags`, then add a new post.
   - All three should appear live, including updated tag counts on `/tags/`, without a restart.

**Results (2026-11-28):**
- Routes: all 96 baseline routes build and return 200 on the Vercel preview (95 + the 404 page, which returns 404); every response carries the security headers and CSP.
- Visual: all 52 baseline screenshots re-taken (`docs/migration/after/`, side-by-side in `docs/migration/compare.html`; both gitignored). Differences are explained: avatar/photo resampling (no image optimization), code token colors (#319), `kafka2scaler` one code block 24px shorter (Prism blank line), About's empty heading removed, footer credit removed.
- Links: internal links, anchors, images, feeds all OK. Pre-existing content link rot filed as #320.
- SEO: canonical, OG and Twitter tags as before; Google Rich Results Test: 1 valid Article item. Feeds valid (W3C).
- Lighthouse (median of 3, old Next → Astro): home mobile perf 96 → 100, LCP 2.8 s → 1.4 s, JS 274 KB → 0, page weight 392 → 74 KB; `kafka2scaler` mobile perf 94 → 100, LCP 3.1 s → 1.5 s (after restoring lazy loading for Markdown images).
- Dev loop: body edits, tag changes (including `/tags/` counts), and new posts all appear live in `pnpm dev`.

### Phase 10: Cutover

1. Bump `package.json` to **0.4.0** as the branch's last commit (`build: bump to v0.4.0`), open the PR with that title, and merge `astro-migration` → `master` after the Vercel preview passes Phase 9.
2. Watch the production deploy. Spot-check the top pages, `/feed.xml`, and `/sitemap.xml`, and check that Umami and TelemetryDeck receive hits.
3. Resubmit the sitemap in Google Search Console (optional).
4. After production is confirmed, delete the old `NEXT_UMAMI_ID` and `NEXT_PUBLIC_*` env vars in Vercel, and optionally switch the dashboard framework preset to Astro to match `vercel.json`. Keep `ENABLE_EXPERIMENTAL_COREPACK` and `COREPACK_ENABLE_STRICT` (they pin pnpm via `packageManager`).
5. Rollback plan: the previous Vercel deployment can be promoted in one click. Keep the old env vars until you're past the point of rolling back.
6. #297 (katex hold) and #315 (qs/postcss-selector-parser pins) close via the PR. Update the Claude memories that describe the Next setup (pliny overrides, shadcn build dep, Contentlayer-in-dev, `@next/third-parties`).

---

## 4. Known issues fixed along the way

- Per-tag RSS feeds include drafts (`scripts/rss.mjs` doesn't filter).
- RSS `managingEditor`, `webMaster`, and item `author` render as `undefined (Robert Tucker)`, because `siteMetadata` has no `email`.
- Author identity is duplicated: the About page links `twitter.com/robertwtucker` while the footer links `x.com/robertwtucker`.
- The sitemap omits `/about/`, `/speaking/`, and the tag pages.
- Blog and tag pagination counts are computed from all posts, drafts included, in some places and published posts in others.
- Dev doesn't regenerate content under Turbopack (the root cause of this migration).
- `next.config.js` has dead webpack config, and `jsconfig.json` is shadowed by `tsconfig.json`.

## 5. Follow-ups (out of scope)

Filed as GitHub issues at plan close:

- #321: move hosting to S3 + CloudFront
- #322: optimize post images with `astro:assets`
- #323: consider `<ClientRouter />` (view transitions)
- #324: upgrade pnpm 10 → 12
- #320: broken links in older posts (found by the Phase 9 link check)
- #317, #318, #319: Astro defaults overridden for parity (see §0)
