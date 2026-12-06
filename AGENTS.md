# AGENTS.md

This file provides guidance to coding agents when working with code in this repository.

## Commands

```bash
pnpm dev          # astro dev (content, frontmatter, and tag edits reload live)
pnpm build        # astro check → astro build → pagefind --site dist
pnpm preview      # serve dist/ locally
pnpm typecheck    # astro check (CI runs this before the build)
pnpm lint         # eslint --fix src (eslint-plugin-astro + typescript-eslint + prettier)
```

The package manager is **pnpm** (version pinned in `package.json#packageManager`). There are no tests in this project.

**Search in dev:** Pagefind indexes the built site, so the index only exists after `pnpm build`. `pnpm dev` serves the last-built `dist/pagefind/` (Vite middleware in `astro.config.mjs`), so run `pnpm build` once; dev search results reflect that build, not unsaved edits.

## Architecture

A personal blog/portfolio built with **Astro 7** (static output) and **Tailwind CSS v4**, hosted on AWS (private S3 bucket behind CloudFront) and deployed by GitHub Actions from a single long-running `master` branch. Originally adapted from timlrx's tailwind-nextjs-starter-blog; migrated from Next.js/Contentlayer/Pliny in v0.4.0 (plan and baseline in `docs/astro-migration.md`, `docs/migration/`). No UI framework: components are `.astro` files with small `<script>` tags.

### Content

- Posts: `src/content/blog/*.mdx`, a content collection defined in `src/content.config.ts` (Zod from `astro/zod`). Frontmatter: `title`, `date`, `tags`, `draft`, `summary`, `images`, `lastmod` (also allowed: `layout`, `canonicalUrl`).
- About page: `src/content/about.md`, imported directly by `src/pages/about.astro` (not a collection). Its frontmatter holds only `title` (page heading; also satisfies markdownlint MD041), `avatar`, `occupation`, `company`.
- Helpers in `src/lib/posts.ts`: `getAllPosts` (drafts included, for post pages), `getPublishedPosts` (drafts hidden in production; for lists, tags, feeds, sitemap), `getTagCounts`, `postsWithTag`, `postUrl`, `readingTime`, pagination.
- Dates format in UTC (`src/lib/format.ts`) so local and CI builds agree.
- Images: post, banner, and project images live in `src/assets/images/` (astro:assets: WebP `srcset`, width/height). MDX references them by relative path (`../../assets/images/...`). Frontmatter `images` keeps the public `/static/images/...` URL, the post's stable `og:image`: `src/pages/static/images/[...path].ts` republishes the originals at those URLs, and `imageAsset()` (`src/lib/images.ts`) maps the URL to the asset for the banner. `public/static/images/` holds only images used by URL (avatar, default social banner).
- Markdown runs through **Sätteri** (Astro 7's default), configured in `astro.config.mjs`: mdast plugin `markdownImages` (lazy images; a paragraph holding a local image renders as `<div>`), then hast plugins `satteriHeadingIdsPlugin()` and `headingLinks` (the heading anchor + link icon). Smart punctuation is on (Astro default). Shiki dual themes `github-light` / `github-dark` with `defaultColor: false`; the per-mode colors are applied in `global.css`.
- MDX components (passed via `<Content components>` in `src/pages/blog/[...slug].astro`): `a` → `Link`, `pre` → `mdx/Pre` (copy button), `table` → `mdx/TableWrapper`, `TOCInline` (reads `props.toc`), `YouTube`.

### Routing

- `src/pages/`: `index`, `blog/index` + `blog/page/[page]` (page 1 = featured + 7), `blog/[...slug]`, `tags/index`, `tags/[tag]/index` + `tags/[tag]/page/[page]`, `about`, `projects`, `speaking`, `404`.
- Endpoints: `feed.xml.ts`, `tags/[tag]/feed.xml.ts` (`src/lib/rss.ts`; item guids are `/blog/<slug>` without a trailing slash, don't change them), `sitemap.xml.ts`, `robots.txt.ts`.
- URLs always end in `/` (`trailingSlash: 'always'`). Internal links should too; `Link.astro` adds the slash to internal page paths.

### Components and layouts

- `src/layouts/`: `BaseLayout` (head, header, footer, search), `PostLayout`, `PostListLayout`, `AboutLayout`.
- `src/components/`: `BaseHead` (meta tags, theme init script, analytics), `Header`, `ThemeSwitch` (native popover), `MobileNav` (`<dialog>`), `Search` (Pagefind Component UI modal, loaded on first use; ⌘K), `Comments` (Giscus on click), plus `list/`, `post/`, `mdx/`.
- Theme: `localStorage.theme` = `light` | `dark` | `system`; the `.dark` class and `color-scheme` go on `<html>` (same contract as next-themes). Use `window.__setTheme` / `__getTheme`.
- Astro 7 renders each component's `<script>` where the component sits; keep scripts inside the component's wrapper element so they don't become extra flex/space-x children.
- Path aliases: `@/components/*`, `@/layouts/*`, `@/lib/*`, `@/config/*`, `@/data/*`, `@/styles/*` → `src/`.

### Configuration

- `src/config/site.ts`: site metadata and the single source of author identity (name, social links). Env vars (read via `import.meta.env`): `PUBLIC_UMAMI_ID` (Production only), `PUBLIC_TELEMETRYDECK_APP_ID`, `PUBLIC_GISCUS_REPO`, `PUBLIC_GISCUS_REPOSITORY_ID`, `PUBLIC_GISCUS_CATEGORY`, `PUBLIC_GISCUS_CATEGORY_ID` (GitHub repository variables), and `PUBLIC_DEPLOY_ENV`, which CI sets to `production` for pushes to `master` and `preview` otherwise (TelemetryDeck test mode keys off it). Analytics render only in production builds with an ID set.
- `src/config/nav.ts`, `src/data/projects.ts`, `src/data/talks.ts`.
- Deploy: `.github/workflows/ci.yaml`. Pushes to `master` and pull requests targeting `master` run the build job; pushes to `master` also run the `deploy` job (`Production` environment): GitHub OIDC → IAM role, `aws s3 sync` (`_astro/` first, immutable, never pruned; then everything else with `--delete`, `max-age=0, must-revalidate`), CloudFront invalidation. AWS settings are `Production` environment variables (`AWS_ROLE_ARN`, `AWS_REGION`, `S3_BUCKET`, `CF_DISTRIBUTION_ID`).
- Hosting config lives in AWS, not the repo. Two CloudFront Functions on the default behavior: viewer request appends `index.html` to directory paths and 301s extensionless paths to the trailing-slash URL; viewer response sets the security headers and **CSP** (add any new third-party script, style, frame, or connect host there). 403/404 map to `/404.html`.

### Styling

- Tailwind v4 via `@tailwindcss/vite`; styles in `src/styles/global.css` (theme tokens, typography plugin, Pagefind `--pf-*` theme).
- Font: Space Grotesk through Astro's Fonts API (`--font-space-grotesk`), self-hosted at build time.
- Prettier: no semicolons, single quotes, 100 char width, trailing commas (ES5); `prettier-plugin-astro` then `prettier-plugin-tailwindcss`.
