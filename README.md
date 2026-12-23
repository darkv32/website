# Tang Yetong - Personal Portfolio

A responsive personal portfolio and technical blog built with Next.js, TypeScript, and Tailwind CSS.

Live site: https://tangyetong.com

## 🛠 Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Language**: TypeScript
- **Styling**: Tailwind CSS 3
- **UI Components**: Radix UI primitives
- **Icons**: Lucide React
- **Content**: JSON data files + Markdown rendering (`react-markdown`)
- **Deployment**: Vercel

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- [Bun](https://bun.sh) (the lockfile is `bun.lock`) or npm

### Installation

1. Clone the repository:
```bash
git clone https://github.com/darkv32/website.git
cd website
```

2. Install dependencies:
```bash
bun install
```

3. Start the development server:
```bash
bun run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📝 Customization

### Content

The front page carries every section as a band on `/`, and the footer links scroll between them. Each section also has a page of its own, in the same colours: `/about`, `/experience`, `/blog` (with `/blog/[slug]` for articles), `/hobbies` and `/contact`. The nav tabs always go to those pages, and the tab for the page you are on is highlighted.

- `lib/config.ts` - Base URL, author details, social links, SEO keywords. `robots.txt`, the web manifest and the favicon are generated from it. Each page's share image is an `opengraph-image.tsx` next to it, drawn by `lib/brand-image.tsx`; a new page needs one, or it has no share image
- `data/site-data.json` - Experience timeline
- `data/blog-data.json` - Blog posts (Markdown content)
- `components/field/hero.tsx` - Hero copy and photos
- `components/field/off-clock-band.tsx` - Hobbies band
- `components/field/hobbies-page.tsx` - The `/hobbies` page (poster shelf, bubbles, barracks)

### Styling

The front page is styled by `components/field/field.module.css`; the extra pieces on the section pages are in `components/field/pages.module.css`. Blog articles use Tailwind with the CSS variables in `app/globals.css` (configured in `tailwind.config.ts`); the rendered Markdown is styled by `.article-content` there. Articles are rendered on the server, so the Markdown and syntax-highlighting code never reaches the browser. Only `bash` and `kotlin` are registered for highlighting; add any new language in `components/blog/blog-article.tsx`.

### Components

- `components/field/` - The front page bands (most also render their full page with `asPage`) and their shared section links
- `components/blog/` - Article, table of contents and related-post card
- `components/ui/` - Radix-based primitives. The toaster is mounted by `lazy-toaster.tsx` the first time a toast is raised, so Radix Toast is not in the initial bundle
- `lib/` - Config, data access, SEO, and small shared helpers: `dom.ts` (key-guard, reduced-motion check, frame-coalesced scroll watcher) and `math.ts` (`clamp`, `lerp`)

## 🤖 Visit log

The site notes which AI crawlers and agents read it, by the name in their User-Agent (GPTBot, ClaudeBot, Claude-User, PerplexityBot and so on), as a count per day, agent and page. It is written after the response is sent and does nothing for an ordinary browser. Only visitors that say who they are can be seen: an agent driving an ordinary browser looks like a person. No addresses are kept.

- `proxy.ts` - Spots the visit and records it
- `lib/visits/` - `agents.ts` is the list of known crawlers and agents, `db.ts` is the only code on the site that touches the database
- `scripts/visits.ts` - Reads the log from your own machine, with no login: `bun run visits` covers the last 7 days, `bun run visits 90` the last 90
- `db/schema.sql` - The table, for reference. The site creates it itself on first use

It is stored in [Turso](https://turso.tech). Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in `.env.local`, and add the same two on Vercel. Without them the site works as normal and records nothing. For local development without Turso, set `TURSO_DATABASE_URL=file:local.db` (git ignores `*.db`).

## 🚀 Deployment

The site is deployed on Vercel. Pushing to `main` triggers a deploy once the repository is connected to a Vercel project.

The site lives at `https://tangyetong.com`. If you change the domain, set `NEXT_PUBLIC_SITE_URL` (on Vercel, or in `.env.local`) to the new address and redeploy; the sitemap, robots, feed, canonical links, structured data and share-image URLs all follow it. Without it the site falls back to the default address in `lib/config.ts`.

## 🔎 Search and agent discovery

What is in place, so a post can be found by people searching and by agents reading:

- Each post has its own `seo` block in `data/blog-data.json`: `metaTitle` (about 60 characters, search terms first), `metaDescription` (about 155), `keywords`, and `about`, the software or topics it covers, which become `about` in the structured data. Put the words people actually type into a search box in the title, the description, the `excerpt` (shown under the heading) and the first paragraphs. The post's `title` can stay creative
- Every page has a canonical link, Open Graph and Twitter cards, and one JSON-LD graph (`lib/seo.ts`). `/sitemap.xml` and `/feed.xml` list every post
- `/robots.txt` names the AI crawlers and assistants (OAI-SearchBot, Claude-SearchBot, PerplexityBot and so on) and welcomes them
- `/llms.txt` is a map of the site that links every post; `/llms-full.txt` is the full text of all of them. A post is also plain markdown at `/blog/<slug>.md`, and at its own address for a client that sends `Accept: text/markdown`. For an interactive post, `content` in `blog-data.json` is the plain-text version these use, so keep it in step with the page
- Bing's index feeds ChatGPT search, Copilot and DuckDuckGo. `bun run indexnow` pings IndexNow; the key file is `public/<key>.txt` and the key is in `lib/config.ts`

Two things only the site owner can do: verify the site in [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters) (paste the codes into `googleVerification` and `bingVerification` in `lib/config.ts`), then submit `/sitemap.xml` in each. A custom domain also helps far more than any tag.

## 🔧 Scripts

- `bun run dev` - Start development server
- `bun run build` - Build for production
- `bun run start` - Start production server
- `bun run lint` - Run ESLint
- `bun run type-check` - Run TypeScript type checking
- `bun run visits` - Show which crawlers and agents read the site lately
- `bun run indexnow` - List the pages that would be sent to Bing and the other IndexNow search engines; `bun run indexnow -- --send` submits them. Run it after a deploy
- `bun run analyze` - Build with the bundle analyzer (uses webpack)

## 📱 Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## 📄 License

MIT License - feel free to use this as a template for your own portfolio.
