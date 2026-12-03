# ForteFolio / MakeMyForte

ForteFolio is a React resume builder with Firebase authentication and storage,
24 resume layouts, AI-assisted writing, public publishing, and PDF/DOCX export.

## Features

- Google sign-in through Firebase Authentication
- Private resume CRUD backed by Firebase Realtime Database
- Six resume sections: personal details, education, experience, skills,
  projects, and references
- 24 core, modern, professional, and regional templates
- Persistent template, color, font, font-size, section-order, and starred-section
  settings
- Five-second debounced autosave plus explicit saving and navigation protection
- Gemini-powered resume suggestions, enhancement, cover letters, SOPs, and
  interview questions
- Explicit publish/unpublish workflow using separate public resume snapshots
- Template-faithful browser print / Save as PDF
- Standard text PDF and editable DOCX exports

## Technology

- React 18 and Vite
- Material UI and Framer Motion
- Firebase Authentication and Realtime Database
- Netlify Functions
- Google Gemini through `@google/genai`
- Vitest and Testing Library

The active backend is Netlify Functions plus Gemini. The former Firebase
Functions/OpenAI implementation has been removed.

## Requirements

- Node.js 22.12+ recommended (also supports 20.19+ and 24+)
- A Firebase project with Google authentication and Realtime Database enabled
- A Gemini API key
- A Firebase service account for the Netlify Functions runtime
- Netlify CLI for full local AI testing

## Local setup

```bash
npm install
npm install --prefix netlify/functions
cp .env.example .env
npm run dev
```

`npm run dev` starts the frontend at `http://localhost:5173`. AI features expect
Netlify Functions at port 8888, so use this for full-stack development:

```bash
npx netlify dev
```

## Environment variables

Frontend Firebase variables:

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_DATABASE_URL
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
VITE_FIREBASE_MEASUREMENT_ID
```

Server-only Netlify variables:

```text
GEMINI_API_KEY
FIREBASE_SERVICE_ACCOUNT_JSON
FIREBASE_DATABASE_URL
ALLOWED_ORIGINS
ADMIN_EMAILS
```

`FIREBASE_SERVICE_ACCOUNT_JSON` must contain the complete Firebase service
account JSON document. `ALLOWED_ORIGINS` is an optional comma-separated list in
addition to the production and local origins built into the function.

Never prefix server secrets with `VITE_`; Vite-prefixed values are exposed to
the browser.

## Data and publishing model

Private data remains under:

```text
users/{uid}/resumes/{resumeId}
```

Only the owner can read or write it. Presentation settings use the canonical:

```text
metadata.presentation
├── template
├── colorScheme
├── fontFamily
├── fontSize
├── sectionOrder
├── starredSections
└── hiddenSections
```

Older `metadata.template`, `metadata.colorScheme`, and `metadata.color` records
are read through compatibility normalization.

Sharing never makes the private branch public. Selecting “Share Public Link”
saves the resume and creates a bounded snapshot at:

```text
publicResumes/{uid}/{resumeId}
```

Anyone can read that published snapshot. Only its owner can publish, update, or
remove it. “Disable Public Link” on the dashboard removes the snapshot.

Deploy database rules after changing the sharing model:

```bash
npx firebase-tools deploy --only database
```

## AI security

The browser sends a current Firebase ID token to both AI functions. Functions
verify the token with Firebase Admin before calling Gemini.

- Main generation: 50 requests per user per one-hour window
- Quick suggestions: 100 requests per user per one-hour window
- Counters are stored durably in Firebase and cannot be accessed by clients
- Prompts and message counts are bounded server-side
- CORS is restricted to configured origins

## Export behavior

- **Template-faithful PDF / Print** opens the browser print dialog; choose
  “Save as PDF” to retain the selected visual template.
- **Standard PDF** creates a consistent single-column document with selectable text.
- **Editable DOCX** creates a standard editable Word layout.

The standard PDF and DOCX exports intentionally do not imitate every visual
template.

## Admin panel

`/admin` is a private panel for the site owner: registered users, how and when
the app is used, blog content, the site announcement, published resumes,
other admins and an audit log. It is served by one Netlify Function
(`netlify/functions/admin.js`) that verifies the caller on every request.

Setup:

1. Set `ADMIN_EMAILS` (comma-separated Google account addresses) in Netlify
   under *Site configuration → Environment variables*, and in the local `.env`.
   It is read only by the function; never prefix it with `VITE_` and never put
   an address in the code.
2. Deploy the database rules: `npx firebase-tools deploy --only database`.
3. Redeploy the site so the function picks up the variable.
4. Sign in to the app with an allowlisted account and open `/admin` once. The
   function stores an `admin` custom claim on the account and the page
   refreshes its token; from then on an **Admin** button appears in the
   dashboard header. Locally the panel needs `npx netlify dev` (plain
   `npm run dev` has no functions).

Who is an admin: an account whose ID token carries the `admin` claim, or whose
verified email is in `ADMIN_EMAILS`. Admins can grant or remove access for
other existing accounts under *Settings → Admins*. An allowlisted address can
only be removed by taking it out of `ADMIN_EMAILS` and then removing its access
in the panel (removing it from the variable alone does not clear the claim).

What is recorded: when a signed-in person uses a feature, the app writes
`usageEvents/{uid}/{id} = { type, at, path }`, where `type` is one of a fixed
list (for example `resume_created`, `export_pdf`, `ai_used`) and `path` is the
first URL segment only. The profile also keeps `createdAt`, `lastLoginAt` and
`lastActiveAt`. No resume content or typed text is recorded, and the privacy
page says so. Events older than 90 days can be removed from *Settings*.

What admins can and cannot see: counts, account details from Firebase
Authentication, resume titles and dates, and published resumes (which are
public anyway). Private resume content is never sent to the panel, and the
database rules do not let an admin read `users/{uid}/resumes`.

Content lives in the Realtime Database: `content/blogPosts/{slug}` (published
posts written in the panel), `contentDrafts/blogPosts/{slug}` (admin-only
drafts), `content/blogOverrides/{slug}` (`hidden` / `featured` for the built-in
posts in `src/content/blog/posts`, whose text is edited in the code) and
`content/site/announcement`. Every change made from the panel is written to
`adminAudit` and shown under *Settings → Audit log*.

Rule changes can be checked against the Firebase database emulator; the unit
tests in `tests/database-rules.test.js` and `tests/admin-function.test.js`
cover the rule contract, the admin gate and the aggregation helpers.

## Commands

```bash
npm run dev
npm run lint
npm test
npm run test:watch
npm run build
npm run preview
```

The test suite covers normalization, persistence payloads, autosaving,
navigation protection, public snapshot behavior, database-rule contracts, and
AI authentication/CORS boundaries.

## Deployment

Netlify runs:

```bash
npm install --prefix netlify/functions
npm ci
npm run build
```

Configure all server variables in Netlify, deploy Firebase database rules, and
then deploy the site. Node.js 22 is configured in `netlify.toml`.


## Resume workflow upgrade — September 2026

The editor now commits each input immediately to a single document state. Cloud
saving remains debounced by five seconds. Changing sections immediately no longer
loses the last keystrokes, and visiting a blank section does not create a saved
placeholder entry. Ctrl/Cmd+S saves, while browser navigation and explicit exit
controls protect unsaved work.

### Faster creation

- New resumes start with the signed-in user's name and email.
- Desktop editing includes a live preview that can be hidden for more space.
- Import existing resume **text** with AI, review the extracted sections, then
  apply the result. PDF/DOCX file parsing is not included; paste their text instead.
- Download and restore JSON backups, including presentation settings.
- Undo and redo up to 50 groups of changes, including imports and AI applications.
- Unsaved recovery drafts are stored per user and resume in **sessionStorage**.
  They survive refreshing the same tab. This is not a full offline app: an initial
  load still requires connectivity, and closing the tab can discard its recovery
  draft. Cloud synchronization resumes after reconnecting.
- The resume coach provides an actionable seven-item writing checklist. It does
  not require references or projects and does not claim to predict ATS results.
- Paste a job description for a local keyword comparison. Draft a factual summary
  using the resume and job description, review/edit it, and apply it explicitly.
- Experience bullet rewrites also require review before replacing the original.
- Job search opens LinkedIn or Indeed with the chosen role and location. The
  disconnected `/api/jobs/search` integration has been replaced; no jobs backend
  or invented in-app listings are used.

### Customization, export and sharing

- Template search and keyboard-operable selection cover all 24 existing layouts.
- Font, font-size and section-visibility controls work on mobile and desktop.
  Font assets are bundled locally.
- Section reordering is supported by **Minimal**, Standard PDF and DOCX. Other
  templates retain their designed section placement, as stated in the controls.
- A shared data layer filters empty entries, applies visibility settings, handles
  legacy field names and removes unsafe website URLs from rendered/exported links.
- DOCX now includes references, portfolio links, project links and experience
  descriptions. PDF supports selectable text, links and flowing multipage entries.
  Standard PDF uses bundled Poppins Latin glyphs; use browser print and check the
  output for scripts outside this font's coverage. Formal PDF accessibility/tagging
  certification has not been performed.
- Public sharing has an explicit review dialog with email, phone, location and
  reference controls. Phone and references are excluded by default from new
  publications. Field controls cannot redact personal details typed into prose.
- Publishing, unpublishing and deleting use atomic database updates. Existing
  public links remain snapshots until updated; a disabled link no longer loads.
- Public and portfolio URLs share a responsive reader with copy-link fallback,
  native sharing, print and useful missing-link/error states.
- Text printouts use text nodes rather than interpolating AI output into HTML.
- Template printing copies Material UI CSSOM rules and removes hidden measurement
  nodes, preserving generated styles in the print window.
- Fixed inverted reference visibility in the Europe, India and USA templates.
- Route pages and PDF/DOCX generation load on demand.

### Backend and deployment

AI import and summary drafting use server-owned JSON schemas with the installed
Google GenAI SDK's `responseJsonSchema` and `abortSignal` configuration. See
[Google's structured output documentation](https://ai.google.dev/gemini-api/docs/structured-output).
`GEMINI_MODEL` optionally overrides the server model; the default remains
`gemini-flash-latest`. Credentials stay on Netlify Functions, and both existing
AI endpoints continue to verify Firebase tokens and apply durable per-user limits.

The contact form now submits to **Netlify Forms** instead of displaying a simulated
success. Enable [form detection in Netlify](https://docs.netlify.com/manage/forms/setup/)
and deploy the included static form in
`index.html`. Local development reports that delivery is unavailable and preserves
the user's message. Live form delivery requires verification after deployment.

Firebase and AI deployment configuration is still required. This change does not
publish the site, deploy database rules, sign into a real Google account, or test
production accounts or real email delivery.

### Verification

```bash
npm ci --legacy-peer-deps
npm install --prefix netlify/functions
npm test
npm run lint
npm run build
npx playwright install chromium  # once, if no Playwright browser is installed
npm run test:browser
```

Unit tests cover saving races, retries, data normalization, privacy filters,
backup validation, text matching, export contents and AI authentication boundaries.
Browser tests exercise the actual application components and routing with isolated
Firebase/authentication fixtures and controlled AI HTTP responses. They cover
immediate section switching, recovery, undo/redo, mobile customization, all 24
templates, imports, writing review, PDF/DOCX downloads, public sharing, browser Back,
AI failure, reconnecting after offline edits, print styling and preserving contact
messages when delivery is unavailable. Validation completed with 33 passing unit
tests and 12 passing browser scenarios; the production build passes. Lint reports
zero errors and 26 existing warnings. These tests do not establish live
Firebase, Gemini or Netlify Forms availability.

Browser artifacts are written to `test-results/` and are ignored by Git.

## Landing page, installable app and design tokens — December 2026

- `/` is now a full landing page (`src/pages/LandingPage.jsx`, sections in
  `src/components/Landing/`). It replaces the former login-only page. Its
  illustrations are schematic and its claims are limited to what the app does;
  the previous invented user count and testimonial were removed.
- Install and update prompts are in `src/components/Pwa/PwaNotices.jsx`. To
  announce a release, edit `src/release-notes.json` (bump `version`, list the
  new features) and deploy: people with the app open get a card listing those
  notes with "Update now" and "Later". The install card appears on the home
  page and dashboard, and stays away for 14 days after "Not now". In
  development, add `?pwa=update`, `?pwa=install`, `?pwa=install-ios` or
  `?pwa=whatsnew` to any URL to preview a card.
- The site is an installable PWA built with `vite-plugin-pwa`. The manifest and
  service worker are configured in `vite.config.js`; registration, the install
  prompt and update handling live in `src/pwa.js` and `src/hooks/usePwa.js`.
  The service worker precaches the app shell only. Updates are applied when the
  user accepts the "new version" notice. Resume data and AI still need a
  connection. The service worker is registered in production builds only; test
  it with `npm run build && npm run preview`.
- Colours, gradients, radii, shadows and the font stack come from
  `src/design/tokens.js`. Use it instead of declaring palettes in components.
  The interface font is Plus Jakarta Sans, bundled locally.
- The dashboard and editor were adjusted for phones: single-row header, compact
  resume rows, full-word bottom navigation with safe-area padding, and a
  one-row preview toolbar.

Install with `npm ci --legacy-peer-deps`. Validation for this change: 33 unit
tests and 13 browser scenarios pass (including a landing-page smoke test), the
production build passes, and a production preview was checked for a valid
manifest, an active service worker and an offline reload of the landing page.
Lint reports zero errors and 26 existing warnings. Not verified: installation
on a physical phone, and Google sign-in inside an installed iOS app.

## Rule-based resume coach — December 2026

The resume coach now includes a writing review that runs entirely in the
browser, with no AI or network calls (`src/services/resumeCoach/`). It checks
contact details, the summary, experience wording (duty phrasing, tense, action
verbs, missing numbers, passive voice, length), spelling and spacing, dates,
ordering and gaps, skills, projects and overall length. Results are a score per
area and a prioritised list of suggestions. Mechanical corrections (spelling,
spacing, capitals, duplicate skills, punctuation style) can be applied in one
step; wording rewrites are offered one at a time. Every applied change is a
separate undo step, and any suggestion can be ignored.

Word lists and patterns live in `lexicon.js`; add to them to extend coverage.
The rules are English-only heuristics and can be wrong, which is why wording
checks are low severity and ignorable. The score reflects these conventions
only; it is not an ATS score or a hiring prediction. Covered by
`tests/resume-coach.test.js` and a browser scenario.

## Neumorphic theme — December 2026

The app uses a soft, raised-surface ("neumorphic") look: a lavender surface,
raised tiles, pressed-in fields, and a deep indigo panel for headers and the
bottom bar.

- Colours and shadows are in `src/design/tokens.js` (`neu`), and the Material UI
  rules shared by the app theme and the editor theme (light and dark) are in
  `src/design/neumorphic.js`. Reusable pieces are in `src/components/Neu/`:
  `NightPanel`/`CurvedSheet` (indigo header with the light sheet curving over it),
  `NotchBar` (top bar with the avatar in a centre bump), `Dock` (bottom bar that
  dips around a floating centre button, light or night tone) and `Tile`.
- Raised and pressed shapes only work on the surface colour, so use `neu.base`
  or `neu.face` for backgrounds instead of white.
- Resume documents are rendered with their own frozen theme
  (`src/theme/documentTheme.js`), so the app's look never changes a resume on
  screen, in print or in a shared link.
- Text colours meet WCAG AA on the surface. Inputs and selected items keep a
  visible outline as well as a shadow, because shadow-only neumorphism does not
  give controls a 3:1 boundary.

## SEO and blog — December 2026

### What search engines and link previews see

The app is a client-rendered SPA, so on its own every URL would serve the same
empty shell to anything that does not run JavaScript (LinkedIn, WhatsApp, Slack
and X previews never do). `npm run build` therefore runs
`scripts/prerender.mjs` after `vite build`. For the home page, the static
pages, `/blogs`, each topic page and every post it writes a static HTML file
containing that page's own title, description, canonical URL, Open Graph and
Twitter tags, robots tag and JSON-LD, plus real, readable content inside
`#root` (the full article for posts). React then mounts with `createRoot` and
replaces that content; there is no hydration. The same script writes
`sitemap.xml`, `robots.txt` and an Atom feed (`/feed.xml`) to `public/` and
`dist/`.

- One source of truth: `src/seo/` (`site.js`, `routes.js`, `meta.js`) is plain
  JavaScript used by both the prerender script and the runtime `<Seo>`
  component (`src/components/Seo/`), which swaps the managed tags (marked
  `data-seo`) on every navigation. `RouteSeo` in `App.jsx` gives each path a
  default (and `noindex` for private or unknown paths); a page's own `<Seo>`
  overrides it. To change a title or description, edit `src/seo/routes.js`.
- URLs have no trailing slash. Pages are written as `dist/blog/<slug>.html`,
  which Netlify serves at `/blog/<slug>` directly, with no redirect.
- Admin-written posts (Realtime Database `content/blogPosts`, with
  `content/blogOverrides` hiding or featuring built-in posts) are fetched from
  the public REST endpoint at build time when `VITE_FIREBASE_DATABASE_URL` or
  `FIREBASE_DATABASE_URL` is set and reachable, and skipped silently otherwise.
  A post published after the last deploy is still shown by the app, but is only
  prerendered and added to the sitemap by the next deploy: trigger a deploy
  after publishing from the admin panel (a Netlify build hook is the easy way).
- The FAQ structured data on the home page is generated from
  `src/content/faq.js`, the same list the visible FAQ renders. The product is
  described as a free-to-use `WebApplication`; no ratings, reviews or prices
  are claimed.

### What is and is not indexed

| Indexed (`index, follow`, in the sitemap) | Not indexed |
| --- | --- |
| `/`, `/about-us`, `/our-team`, `/contact-us`, `/privacy-policy`, `/terms-and-conditions`, `/copyright` | `/dashboard`, `/resume/*`, `/admin/*` (meta robots, `X-Robots-Tag`, and `robots.txt`) |
| `/blogs`, `/blogs/category/<topic>`, `/blog/<slug>` | `/preview-only/*`, `/portfolio/*` (old share links) |
| `/r/<slug>` only when its owner turns on "Let search engines list this page" | `/r/<slug>` by default, search views (`/blogs?q=…` canonicalise to the listing), and not-found pages |

### Netlify behaviour relied on

Routing is in `public/_redirects`; `netlify.toml` no longer has a catch-all.

- Existing files win over rewrites that are not forced, so prerendered pages
  are served as files and `/blog/<slug>` resolves to `blog/<slug>.html`.
- Client-rendered routes (`/dashboard`, `/resume/*`, `/admin/*`, `/r/*`,
  `/preview-only/*`, `/portfolio/*`, and `/blog/*` for posts not yet
  prerendered) are rewritten to `app.html`, a neutral, empty copy of the shell
  with no canonical or robots tag. **When you add a client-rendered route to
  `App.jsx`, add it to `public/_redirects`** (`tests/seo-build-config.test.js`
  fails if you forget).
- Everything else gets `404.html` with a real 404 status. That file still
  loads the app, which shows its "Page not found" screen (also `noindex`), so
  a route missing from `_redirects` keeps working for people; only its status
  code is wrong. The trade-off against the old `/* → /index.html 200` rule is
  that list to maintain, in exchange for no soft 404s and missing assets no
  longer answering with HTML.
- The service worker precaches `app.html` (not `index.html`, the prerendered
  pages or article chunks) and uses it as the navigation fallback, so returning
  visitors and the installed app never flash home-page content on other routes.
- `public/_headers` sends `X-Robots-Tag: noindex` for the private areas and
  keeps prerendered HTML revalidated on every request.

None of the Netlify behaviour can be exercised locally; check it once after
the first deploy (see below).

### Adding a blog post

Create `src/content/blog/posts/<slug>.js` (the file name must equal the slug):

```js
export default {
  slug: "my-post",
  title: "At most 65 characters",
  description: "120 to 155 characters, used for search results and cards.",
  category: "resume-basics", // an id from src/content/blog/categories.js
  tags: ["resume length"],
  publishedAt: "2026-12-01",
  updatedAt: "2026-12-01",
  readMinutes: 6,
  body: `Markdown…`,
};
```

Nothing else needs registering: the index, topic counts, related posts,
prerendering, sitemap and feed pick it up. The body is Markdown limited to
`##`/`###` headings, paragraphs, `- ` and `1. ` lists, `**bold**`, `*italic*`,
`> ` blockquotes (which may contain paragraphs and bullet lists) and links.
`src/content/blog/markdown.js` escapes all HTML and renders only those
constructs; links to `/…` use the router and external links open in a new tab
with `rel="noopener noreferrer"`. `tests/blog-markdown.test.js` renders every
post and fails on leftover Markdown, unknown tags or links to posts that do not
exist. The index loads post metadata only (`virtual:blog-manifest`, from
`scripts/blog-manifest-plugin.mjs`); each body is its own chunk, fetched when
the post is opened. Covers are drawn from the category
(`src/pages/blog/covers.jsx`); there are no per-post images, and all posts
share `public/og-default.png` as their social image.

### Share links with readable slugs

Publishing a resume now gives it a link such as
`/r/alex-morgan-product-designer-k3x9wq`: the name and job title, ASCII-folded
(`src/services/shareSlug.js`), plus a six-character random suffix that keeps it
unique and hard to guess. The owner can edit the readable part in the share
dialog (lowercase letters, digits and hyphens; availability is checked; the
suffix is kept). Renaming frees the old link.

```text
publicSlugs/{slug}                                 { uid, resumeId, createdAt }
users/{uid}/resumes/{id}/metadata/sharing/slug     kept across unpublish/republish
publicResumes/{uid}/{id}/slug, indexable           copied into the public snapshot
```

A single slug is publicly readable, but the `publicSlugs` list is not, so links
cannot be enumerated. Only the owner can create, change or delete a mapping,
and it must point at one of their own resumes. Unpublishing or deleting a
resume removes its mapping; duplicating a resume does not copy the link. Old
`/preview-only/{uid}/{id}` links keep working and declare the `/r/…` address as
canonical. Public resumes are `noindex` unless the owner opts in, in which case
the page becomes indexable and adds `ProfilePage`/`Person` structured data
built only from the fields they chose to share.

Deploy the rules before releasing this (`publicSlugs` is new):

```bash
npx firebase-tools deploy --only database
```

### After deploying

1. Deploy the database rules (above), then the site.
2. Spot-check routing on the live site: `curl -I https://makemyforte.com/blog/<a-slug>`
   returns 200 with no redirect, `curl -s … | grep '<title>'` shows the post's
   title, `/dashboard` still loads after a hard refresh, and
   `curl -I https://makemyforte.com/no-such-page` returns 404.
3. In Google Search Console, verify `makemyforte.com` as a Domain property
   (DNS TXT record), then submit `https://makemyforte.com/sitemap.xml` under
   Sitemaps. Do the same in Bing Webmaster Tools if you want Bing and
   DuckDuckGo coverage.
4. Use URL Inspection on the home page and one post ("Test live URL", then
   "View tested page") to confirm Google sees the content and the canonical.
5. Run a post and the home page through the Rich Results Test
   (search.google.com/test/rich-results) and the Schema Markup Validator
   (validator.schema.org).
6. Paste a post URL into LinkedIn's Post Inspector to confirm the preview
   card (title, description and the 1200×630 image).
