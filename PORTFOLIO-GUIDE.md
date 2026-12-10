# Portfolio — Complete Developer Guide

## Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Framework | Next.js (App Router + Turbopack) | 16.5.1 |
| UI Library | React | 19.2.4 |
| Styling | Tailwind CSS v4 | 4.x |
| Components | shadcn/ui (v4) | 4.24.1 |
| Animation | anime.js v4 | 4.5.0 |
| Smooth Scroll | Lenis | 1.3.25 |
| 3D | React Three Fiber + Drei + Three.js | 9.6.1 / 10.7.7 / 0.185.1 |
| Blog | next-mdx-remote + gray-matter | 6.0.0 / 4.0.3 |
| Syntax Highlighting | Shiki | 4.3.1 |
| Icons | lucide-react + custom SVGs | 1.24.0 |
| Fonts | Inter (Google Fonts via next/font) | — |

---

## Project Structure

```
portfolio/
├── content/blog/              # MDX blog posts
│   ├── blockchain-voting-guide.mdx
│   ├── building-hand-gesture-mouse.mdx
│   └── deploying-nlp-chatbot.mdx
├── public/
│   ├── manifest.json          # PWA manifest
│   └── sw.js                  # Service worker (stale-while-revalidate)
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout — providers, SEO, JSON-LD
│   │   ├── page.tsx           # Main page — all sections
│   │   ├── globals.css        # All CSS — themes, terminal, utilities
│   │   ├── sitemap.ts         # Dynamic sitemap
│   │   ├── robots.ts          # Robots.txt
│   │   └── blog/
│   │       ├── page.tsx       # Blog listing
│   │       └── [slug]/page.tsx # Dynamic MDX blog post
│   ├── components/
│   │   ├── about/             # About section
│   │   ├── assistant/         # "Ask Me Anything" AI chat
│   │   ├── background/        # AnimatedMesh + SakuraRain canvas
│   │   ├── blog/              # Blog components
│   │   ├── certifications/    # Certifications grid
│   │   ├── contact/           # Contact links grid
│   │   ├── cursor/            # Custom cursor system (3 files)
│   │   ├── github/            # GitHub heatmap + stats
│   │   ├── hero/              # Hero section
│   │   ├── layout/            # Navbar + Footer
│   │   ├── projects/          # Project cards + filtering
│   │   ├── skills/            # Skills grid + SkillBar + SkillRadar
│   │   ├── status/            # Living Now status dashboard
│   │   ├── terminal/          # Personal OS terminal + widgets/
│   │   ├── testimonials/      # Testimonial carousel
│   │   ├── timeline/          # Experience/Education timeline
│   │   └── ui/                # Shared UI components
│   ├── config/                # Data config files
│   │   ├── certifications.ts
│   │   ├── projects.ts
│   │   ├── skills.ts
│   │   ├── testimonials.ts
│   │   ├── timeline.ts
│   │   └── personalOs.ts      # `now` / `hire` command content
│   ├── hooks/                 # Custom React hooks
│   │   ├── useActiveSection.ts
│   │   ├── useIsTouchDevice.ts
│   │   ├── useKeyboardShortcut.ts
│   │   ├── useMousePosition.ts
│   │   ├── usePrefersReducedMotion.ts
│   │   └── useTerminal.ts
│   ├── lib/
│   │   ├── anime.ts           # All animation functions
│   │   ├── askAma.ts          # In-browser retrieval + answers for the chat
│   │   ├── githubActivity.ts  # Latest-commit fetch + relative time
│   │   ├── musicState.ts      # Shared music player state store
│   │   ├── sakuraState.ts     # Sakura rain on/off preference store
│   │   ├── terminalTypes.ts   # Shared Personal OS line/widget types
│   │   └── utils.ts           # cn() helper
│   └── styles/
│       └── cursor.css         # Cursor dot/ring/trail/spotlight styles
```

---

## Layout & Provider Hierarchy

`layout.tsx` wraps the app in this exact order:

```
<html>
  <head> JSON-LD schema </head>
  <body>
    <ServiceWorkerRegistration />  ← production-only SW register
    <ThemeProvider>                 ← ThemeContext + data-theme attr
      <LenisProvider>              ← smooth scroll
        <CursorProvider>           ← React Context for cursor state
          <CustomCursor />         ← dual-layer cursor + trail
          <CursorSpotlight />      ← radial gradient overlay
          {children}               ← page content
        </CursorProvider>
      </LenisProvider>
    </ThemeProvider>
  </body>
</html>
```

---

## Theming System

### How It Works

1. `@theme inline` block in `globals.css` maps Tailwind color utilities to CSS custom properties: `--color-background: var(--background)`, `--color-brand: var(--brand)`, etc.
2. `:root` defines the default dark theme values.
3. `[data-theme="ocean"]` and `[data-theme="forest"]` override those same variables.
4. `ThemeProvider` sets `data-theme` attribute on `<html>` and persists to `localStorage`.

### 3 Themes

| Theme | Primary Hue | Brand Color | Surface |
|---|---|---|---|
| Dark (default) | 200 (cyan) | `#38BDF8` (sky-400) | `#0B1120` |
| Ocean | 220 (blue) | `#60A5FA` (blue-400) | `#0A1628` |
| Forest | 155 (green) | `#4ADE80` (green-400) | `#081510` |

### Adding a New Theme

1. Add `[data-theme="newtheme"]` block in `globals.css` with all CSS variable overrides.
2. Add theme option to `ThemeProvider`'s `themes` array.
3. Update `ThemeToggle` in Navbar to include the new option.

### Key Rule

Brand/surface colors must be defined in `:root` (NOT hardcoded in `@theme inline`) so `[data-theme]` selectors can override them at runtime. `@theme inline` only references `var(--brand)`, `var(--surface)`, etc.

---

## Animation System

### File: `src/lib/anime.ts`

All animations use anime.js v4 named exports (`animate`, `stagger`). Every function checks `prefers-reduced-motion` first.

| Function | What It Animates | Selector |
|---|---|---|
| `animateHeroIntro(containerId)` | Hero badge, title, subtitle, CTA, meta | `.hero-badge`, `.hero-title`, etc. |
| `animateProjectCards()` | Project cards fade-in + slide up | `[data-project-card]` |
| `animateSkills(selector)` | Skill category cards | `[data-skill-badge]` |
| `animateTimeline()` | Timeline nodes + lines | `[data-timeline-node]`, `[data-timeline-line]` |
| `animateSectionEntry(sectionId)` | Generic section reveal | `#${sectionId} > *` |
| `animateCounter(el, target, duration)` | Count-up for stat numbers | Direct element reference |
| `animateTyping(el, text, speed)` | Typewriter text | Direct element reference |
| `animateFilterChange(containerId)` | Project filter transition | `#${containerId} [data-project-card]` |

### Adding a New Animation

1. Create function in `src/lib/anime.ts` with `prefersReducedMotion()` guard.
2. Add `data-*` attribute to target elements.
3. Call the function from a `useEffect` with IntersectionObserver for scroll-triggered animations.

---

## Cursor System

### 3 Files

| File | Purpose |
|---|---|
| `CursorProvider.tsx` | React Context providing `useCursorContext()` and `useCursorState()` |
| `CustomCursor.tsx` | Dual-layer cursor: outer dot + inner ring + 6 trailing dots |
| `CursorSpotlight.tsx` | Radial gradient overlay that follows cursor |

### 6 Cursor States

| State | Trigger | Visual |
|---|---|---|
| `default` | Resting | Small dot + ring |
| `link` | Hovering `<a>` or `[data-cursor="link"]` | Expanded ring, brand color |
| `button` | Hovering button elements | Filled ring, brand-secondary color |
| `text` | Hovering text/input areas | Thin I-beam cursor |
| `project` | Hovering project cards | Spotlight effect, accent color |
| `terminal` | Terminal open | Terminal-themed color |

### Section-Based Color Shifting

`CustomCursor` listens to `data-cursor-section` attribute on sections to shift cursor colors per section.

---

## Personal OS Terminal

The terminal is a lightweight personal OS rather than a static easter egg: it boots, runs commands with effects, and renders interactive widgets that can drive the real page.

### Files

| File | Purpose |
|---|---|
| `Terminal.tsx` | Toggle logic (Ctrl+`), Escape to close |
| `TerminalWindow.tsx` | Chrome, boot sequence, auto-scroll, shell wiring |
| `TerminalInput.tsx` | Blinking cursor, command history (up/down arrows), Ctrl+L clear |
| `TerminalOutput.tsx` | Color-coded line rendering + widget dispatcher |
| `widgets/ProjectsWidget.tsx` | Filterable, expandable project list |
| `widgets/SkillsWidget.tsx` | Animated skill tree with proficiency bars |
| `widgets/HireWidget.tsx` | Availability panel + mailto contact form |
| `widgets/HackWidget.tsx` | Matrix rain easter egg (reduced-motion safe) |
| `useTerminal.ts` | Command registry, execution, history, effects |
| `config/personalOs.ts` | Content for `now`, `hire`, and availability |
| `lib/terminalTypes.ts` | Shared line, widget, and effect types |

### Commands

| Command | Description |
|---|---|
| `help [cmd]` | Grouped command list or details for one command |
| `whoami` | Developer info |
| `about` | About the developer |
| `now` | What I'm building, learning, and using right now |
| `projects [filter]` | Interactive project list with category filters |
| `skills [category]` | Animated skill tree with proficiency bars |
| `hire` | Availability, roles, response time, and contact form |
| `theme [name]` | Switch theme: midnight, ocean, forest, sunset, purple |
| `accent [name]` | Switch accent: sky, emerald, amber, rose, violet |
| `open [section]` | Scroll to a portfolio section (aliases: `goto`, `go`) |
| `experience` | Work experience |
| `education` | Education history |
| `contact` | Contact info |
| `certifications` | List certifications |
| `github` | GitHub profile link |
| `joke` | Random dev joke |
| `hack` / `matrix` | Matrix rain animation |
| `neofetch` | System info display |
| `banner` | ASCII art banner |
| `echo <text>` | Print text |
| `clear` | Clear terminal |
| `sudo` | Easter egg |

### Adding a New Command

In `src/hooks/useTerminal.ts`, use the `line()` helper and return an optional effect:

```ts
registerCommand("resume", {
  description: "Jump to the contact section",
  usage: "resume",
  handler: () => ({
    lines: [line("success", "Opening contact...")],
    effect: { kind: "navigate", target: "contact" },
  }),
  aliases: ["cv"], // optional
});
```

Effects available: `theme`, `accent`, `navigate`, `close`.
To add a new widget: extend `TerminalWidget` in `src/lib/terminalTypes.ts`, render it in `TerminalOutput.tsx`, then return `line("widget", "", { kind: "your-widget" })` from a command.

Update `src/config/personalOs.ts` whenever your current focus or availability changes — `now` and `hire` read from it directly.

---

## Living Now Status Dashboard

A collapsible, always-visible rail on the right edge of the home page that makes the portfolio feel alive.

### Files

| File | Purpose |
|---|---|
| `components/status/LivingNow.tsx` | Collapsible panel: now playing, building/learning, last commit, availability |
| `lib/musicState.ts` | Tiny external store syncing the music player with the panel |
| `lib/githubActivity.ts` | Fetches the latest public push + relative time, with a graceful fallback |

### Behavior

- **Now playing** — subscribes to `musicState`; the play button dispatches `OPEN_MUSIC_EVENT` to open the player and start playback.
- **Building / Learning** — shows the first item of each list in `src/config/personalOs.ts`.
- **Last commit** — latest public GitHub push via `api.github.com` (falls back to `personalOs.githubActivity.fallback` when the API is rate-limited).
- **Open to work** — status, response time, preferred role chips, and a button that scrolls to `#contact`.

Edit `personalOS.githubActivity` and `personalOS.now` to keep the panel current. The panel is collapsed by default; Escape or the X button collapses it.

---

## Sakura Rain Ambience

An optional full-screen canvas layer of swirling cherry blossom petals and fine rain (sakura fubuki).

### Files

| File | Purpose |
|---|---|
| `components/background/SakuraRain.tsx` | Canvas renderer: tumbling petals, soft bokeh depth, and rain streaks |
| `components/ui/SakuraToggle.tsx` | Navbar on/off button (pink when active) |
| `lib/sakuraState.ts` | External store + `localStorage` persistence for the preference |

### Behavior

- **Off by default**; the navbar flower button toggles it and saves the choice to `localStorage` (`portfolio:sakura-rain`).
- **Petals** use pre-rendered sprites with depth, two layers of wind, sway, swirl, rotation, subtle lift, and a tumbling scale so they flutter and wander instead of falling straight.
- **Bokeh** — a few out-of-focus pink lights drift behind the petals to add depth without clutter.
- **Rain** is a layer of faint diagonal streaks that shifts subtly with the wind.
- **Reduced motion** renders a single static scene instead of animating; the toggle still works.
- Rendering pauses while the tab is hidden, particle counts scale with viewport area, and the canvas is capped at 2× DPR.

---

## Ask Me Anything (AI Assistant)

A lightweight floating chat that answers questions about Aryan's experience, projects, and stack. It uses local retrieval — no API keys, no network calls, and no visitor data leaves the browser.

### Files

| File | Purpose |
|---|---|
| `components/assistant/AskAma.tsx` | Floating launcher + chat panel, message state, suggestions, links |
| `lib/askAma.ts` | Knowledge base built from real config, tokenizer/scoring, `answerQuestion()` |

### How It Works

1. `lib/askAma.ts` builds a document per project plus hand-written docs for profile, skills, experience, education, certifications, availability, contact, and current focus.
2. Each doc is indexed at module load: token frequency maps, title/topic token sets, and multi-word topic phrases.
3. On submit, `answerQuestion()` tokenizes the question, expands synonyms (e.g. `job` → `hire`, `ai` → `ml`), scores every doc, and returns the best answer plus related source chips and links.
4. `AskAma.tsx` renders the conversation with a short thinking delay, suggestion chips, and a clear-chat action. Hash links close the panel and smooth-scroll to the section; external links open in a new tab.

### Behavior

- Launcher sits above the bottom-right controls; Escape closes the panel.
- Enter sends, Shift+Enter adds a new line.
- Answers stay grounded: if nothing matches, the assistant suggests the topics it can handle instead of inventing an answer.
- To teach it something new, add or edit a `KnowledgeDoc` in `src/lib/askAma.ts`; the index rebuilds automatically.

---

## Project Configuration

### File: `src/config/projects.ts`

```ts
type ProjectCategory = "ai" | "security" | "fullstack" | "cloud";

interface Project {
  id: string;
  title: string;
  description: string;
  longDescription: string;
  image: string;           // Unsplash URL
  tags: { label: string; icon: string }[];
  highlight: string;
  links: { live?: string; github?: string };
  flagship?: boolean;
  category: ProjectCategory;
}
```

6 projects with category-based filtering in `Projects.tsx`.

### File: `src/config/skills.ts`

4 categories (Languages, Frameworks, Security, Tools) with proficiency percentages derived from GitHub repo analysis.

### File: `src/config/certifications.ts`

4 certifications (IBM, Google, LPI) with optional verification URLs.

### File: `src/config/testimonials.ts`

3 testimonials with name, role, company, text, optional avatar.

### File: `src/config/timeline.ts`

Education + work experience data for Timeline component.

---

## Blog System

### Tech: MDX via `next-mdx-remote`

- Posts live in `content/blog/*.mdx`
- Frontmatter: `title`, `date`, `description`, `tags`
- `/blog` — listing page (reads all `.mdx` files via `fs`)
- `/blog/[slug]` — dynamic route renders MDX content
- Shiki for code syntax highlighting

### Adding a New Blog Post

1. Create `content/blog/my-new-post.mdx`:
```mdx
---
title: "My New Post"
date: "2025-01-15"
description: "What the post is about"
tags: ["react", "nextjs"]
---

Content here...
```

2. It auto-appears on `/blog` — no config changes needed.

---

## CSS Architecture

### `globals.css` Structure

1. **Imports**: tailwindcss, tw-animate-css, shadcn/tailwind.css
2. **`@theme inline`**: Maps Tailwind color utilities → CSS vars (referencing `:root` vars)
3. **`:root`**: Default dark theme variable values
4. **`[data-theme="ocean"]`**: Ocean theme overrides
5. **`[data-theme="forest"]`**: Forest theme overrides
6. **`@layer base`**: Body styles, border defaults
7. **`@layer utilities`**: Custom utility classes (`.font-heading`)
8. **Animations**: `gradientShift`, `neon-border`, `animated-gradient-text`
9. **Terminal CSS**: Inlined directly (was separate file, moved for Turbopack compat)
10. **Components**: `.reveal`, `.glass`, `.project-card`, `.timeline-node-pulse`
11. **`prefers-reduced-motion`**: Disables all animations

### Key CSS Variables (per theme)

All themes define these via CSS custom properties:

```
--background, --foreground, --card, --card-foreground,
--popover, --popover-foreground, --primary, --primary-foreground,
--secondary, --secondary-foreground, --muted, --muted-foreground,
--accent, --accent-foreground, --destructive, --border, --input,
--ring, --radius, --surface, --brand, --brand-soft, --brand-dark,
--brandSecondary, --brandSecondary-dark
```

---

## Hooks Reference

| Hook | Purpose |
|---|---|
| `useActiveSection()` | Returns currently visible section ID (IntersectionObserver) |
| `useIsTouchDevice()` | Returns `true` if touch device (disables custom cursor) |
| `useKeyboardShortcut(key, callback)` | Registers keyboard shortcuts |
| `useMousePosition()` | Returns `{ x, y }` mouse position (RAF-driven) |
| `usePrefersReducedMotion()` | Returns `true` if user prefers reduced motion |
| `useTerminal()` | Terminal state, command execution, history navigation |

---

## PWA Setup

### `public/manifest.json`
- `name`: "Aryan Bhalsing — Portfolio"
- `theme_color`: "#0B1120"
- No icons yet (add 192x192 and 512x512 PNGs)

### `public/sw.js`
- Cache name: `portfolio-v2`
- Strategy: stale-while-revalidate
- Only registers in production mode (dev mode skips)

### ServiceWorkerRegistration.tsx
- Runs only in production (`process.env.NODE_ENV === "production"`)
- Unregisters any stale workers before registering new one
- If user sees refresh loop: DevTools → Application → Service Workers → Unregister → hard refresh

---

## SEO Setup

### `layout.tsx`
- JSON-LD Person schema (sameAs: GitHub, LinkedIn, LeetCode)
- OpenGraph meta (1200x630 image)
- Twitter card (summary_large_image)
- Site URL: `https://aryanbhalsing.dev`

### `sitemap.ts`
- Dynamic sitemap generation from `sitemap.xml`

### `robots.ts`
- Allows all crawlers

### Missing
- `public/og-image.png` — needs to be created for social sharing

---

## Build & Run

```bash
npm run dev          # Start dev server (Turbopack)
npm run build        # Production build
npm run start        # Start production server
npm run lint         # ESLint check
```

### Known Issues
- `@/` path alias doesn't work in CSS `@import` — inline CSS directly in `globals.css`
- `lucide-react` has no `Github`/`Linkedin` icons — use custom SVGs from `src/components/ui/SocialIcons.tsx`
- shadcn/ui v4 Button doesn't support `asChild` — use `<a>` tags instead
- `@theme inline` values are build-time — theme variables must be in `:root` and `@theme inline` only references `var(--name)`

---

## Deployment Checklist

- [ ] Create `public/og-image.png` (1200x630) for social sharing
- [ ] Create PWA icons (192x192, 512x512) for `manifest.json`
- [ ] Update `SITE_URL` in `layout.tsx` to actual domain
- [ ] Replace placeholder certification URLs in `config/certifications.ts`
- [ ] Test all Unsplash image URLs still work
- [ ] Run `npm run build` and verify no errors
- [ ] Test service worker in production build
- [ ] Verify theme switching works across all 3 themes
