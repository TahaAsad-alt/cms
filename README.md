# Visual CMS

A decoupled, reusable CMS with **Wix-style on-page editing**. Editors click any text, heading, image, link or repeated item on the real website and change it. **The layout stays in code**, so editors change content and never the design.

- **Backend:** [Payload 3](https://payloadcms.com) (admin, auth, drafts/versions, media), Postgres or SQLite, local or S3 storage.
- **Any frontend:** React/Next components (`@cms/react`) or one `<script>` tag plus `data-cms-*` attributes for plain HTML, WordPress themes, Astro, Vue and so on.
- **Client sites live in their own repos** and install the SDK as versioned packages. The pilot, We Planet, is a separate Next.js repo.

```
apps/cms          Payload CMS: admin + Visual Editor + delivery API        :3000
examples/html     Plain HTML page using the drop-in script                  :3002
packages/protocol Shared types: content values, editor <-> site messages
packages/core     Framework-agnostic SDK: client, DOM binder, edit overlay, cms.js bundle
packages/react    React bindings: <CmsProvider>, <Text>, <RichText>, <Img>, <Bg>, <CmsLink>, <List>
```

## Quick start

```bash
npm install
cp apps/cms/.env.example apps/cms/.env        # SQLite by default, no setup needed
npm run seed                                   # admin@example.com / admin12345 (add SEED_SITE_SLUG=… to also create a site)
npm run dev                                    # builds the SDK, then CMS :3000 + HTML example :3002
```

Open http://localhost:3000/admin, then **Visual Editor**. To edit We Planet, also run its repo (`npm run dev` there, :3001).

For production, use Postgres and S3. Run `docker compose up -d` (Postgres on 5433, MinIO on 9000), then set
`DATABASE_URL=postgres://cms:cms@localhost:5433/cms` and the `S3_*` variables in `apps/cms/.env`.

## How it works

1. A site marks editable content. React sites use components; any other site uses attributes:
   ```tsx
   <Text k="home.hero.title" as="h1">Default text lives in code</Text>
   ```
   ```html
   <h1 data-cms-key="home.hero.title" data-cms-type="text">Default text lives in code</h1>
   ```
2. The CMS stores only what editors changed, as a flat key-to-value map per page (`pages` collection, with drafts and versions). Anything not edited falls back to the default in code, so developers can keep shipping copy changes.
3. **Auto-registration.** When a page opens in the Visual Editor, the site reports every editable element it renders. The keys, types and defaults appear in the CMS form view with zero configuration.
4. **Visual Editor** (`/admin/visual-editor`). It loads the site in an iframe with `?cms-edit=1`, and the SDK then injects an overlay:
   - hover outlines on everything editable; type directly into texts
   - click images to replace or upload them, set alt text, or add a separate mobile image
   - click links and buttons to change the label, URL or new-tab setting
   - list items (cards, rows, logos) can be moved, duplicated or removed
   - desktop, tablet and mobile previews; undo/redo; autosaved drafts; one-click **Publish**
5. **Publishing** makes the draft live. `GET /api/content?site=<slug>&path=/x` (public, cacheable) serves it, and the site's revalidate webhook is called so Next.js refreshes immediately.

### Content keys
- `home.hero.title` is page content, stored on that page.
- `global.footer.copyright` is site-wide (any key starting with `global.`), stored on the site's `__global` page and shared by every page.
- `home.cards.<itemId>.title` is a field of a list item. Lists store their item order, and new items copy the item they were duplicated from.

Value types: `text`, `richText` (sanitised HTML subset), `image`, `link`, `list`. See `packages/protocol`.

## Adding the CMS to a new project

1. In the admin, go to **Settings → Sites → Create**: give it a name, a slug and its preview URL (where the visual editor loads the site). Optionally add a revalidate URL and secret.
2. Integrate the site.

### Installing the SDK in another repo
The SDK packages build to `dist/` and are versioned (`0.1.0`). Until they are on a registry, ship them as tarballs:
```bash
npm run release                 # in this repo -> release/cms-protocol-0.1.0.tgz, cms-core-…, cms-react-…
# copy the three .tgz files into the site repo's vendor/ folder, then in the site repo:
npm i ./vendor/cms-protocol-0.1.0.tgz ./vendor/cms-core-0.1.0.tgz ./vendor/cms-react-0.1.0.tgz
```
To use a registry later (npm or GitHub Packages), run `npm publish` in each `packages/*` folder and install plain versions instead.

### Reusable sections
Write each section with a `prefix` and keep its defaults in a separate file, so it can be placed on any page, any number of times:
```tsx
// sections/Hero/Hero.tsx
import { Text, keyScope } from '@cms/react'
import { heroDefaults, type HeroContent } from './defaults'

export function Hero({ prefix = 'home.hero', defaults }: { prefix?: string; defaults?: Partial<HeroContent> }) {
  const k = keyScope(prefix)               // k('title') -> "home.hero.title"
  const d = { ...heroDefaults, ...defaults }
  return <Text k={k('title')} as="h1">{d.title}</Text>
}

// app/about/page.tsx: same component, its own content
<Hero prefix="about.hero" defaults={{ title: 'About us' }} />
```

### React / Next.js (App Router)
```tsx
// app/page.tsx (server component)
import { CmsProvider } from '@cms/react'
import { getCmsContent } from '@cms/react/server'

export default async function Page() {
  const content = await getCmsContent({ cmsUrl: process.env.CMS_URL!, site: 'my-site' }, '/')
  return <CmsProvider content={content} path="/"><Hero /></CmsProvider>
}

// Hero.tsx
'use client'
import { Text, RichText, Img, Bg, CmsLink, List } from '@cms/react'

export function Hero() {
  return (
    <section>
      <Text k="home.hero.title" as="h1">Big headline</Text>
      <RichText k="home.hero.body" html="<p>Intro with <b>bold</b></p>" />
      <Img k="home.hero.photo" src="/hero.jpg" alt="" />
      <CmsLink k="home.hero.cta" href="/signup">Get started</CmsLink>
      <List k="home.features" items={[{ id: 'a', title: 'Fast' }, { id: 'b', title: 'Visual' }]}>
        {(item) => <article><Text k={item.key('title')}>{item.d.title}</Text></article>}
      </List>
    </section>
  )
}
```
For instant updates on publish, add a route that calls `revalidateTag` (the We Planet repo has one at `src/app/api/cms-revalidate/route.ts`) and set it as the site's revalidate URL.

### Any other stack (plain HTML, WordPress, Astro, Vue, PHP…)
```html
<h1 data-cms-key="home.title" data-cms-type="text">Hello</h1>
<div data-cms-key="home.body" data-cms-type="richText"><p>Intro</p></div>
<img data-cms-key="home.photo" data-cms-type="image" src="/a.jpg" alt="">
<a data-cms-key="home.cta" data-cms-type="link" href="/x">Click</a>
<div data-cms-list="home.cards">
  <div data-cms-item="a"><h3 data-cms-key="home.cards.a.title" data-cms-type="text">One</h3></div>
</div>
<script src="https://YOUR-CMS/sdk/cms.js" data-cms-url="https://YOUR-CMS" data-site="my-site" defer></script>
```
For server-rendered stacks you can also fetch `GET /api/content?site=…&path=…` on the server and print the values, which avoids a flash of default content. Keep the attributes so the visual editor still works.

## Roles
- **Admin** (agency): every site, connection settings, all users.
- **Owner** (client lead): their own sites. Can add and remove editors and owners for those sites. Cannot see webhook secrets, other clients or connection settings.
- **Editor:** edits pages and media on the sites assigned to them. Nothing else.

## Handing a site over to a client
1. **Deploy the CMS** with production settings: `DATABASE_URL=postgres://…`, `S3_*` for media, a fresh `PAYLOAD_SECRET`, `NEXT_PUBLIC_SERVER_URL=https://cms.yourdomain.com`, and `CORS_ORIGINS` set to the site's domain.
2. **Brand it** with `CMS_BRAND_NAME`, `CMS_BRAND_LOGO_URL` and `CMS_SUPPORT_URL`.
3. **Turn on email** with `SMTP_*`. New team members then get a "Set your password" email, and "Forgot password" works.
4. **Point the site at production**: set Sites & connections → preview URL = live domain, plus the publish webhook URL and secret. The site's env then gets `CMS_URL`, `CMS_SITE` and `CMS_REVALIDATE_SECRET`.
5. **Create the client's Owner account** (Team → Create, role Owner, site = theirs). From then on the client invites their own editors.
6. **Lock down**: change or delete the seed admin (`admin@example.com`), and keep at least one agency Admin for support.

The dashboard shows admins a **Handover checklist** that ticks these off from the environment.

**Shared or dedicated instance?**
- *Shared* (one CMS, many client sites): cheapest. Clients are isolated by site, and Owners only see their own.
- *Dedicated* (one CMS deploy per client): suits clients who want their own domain or database, or who may take the CMS in-house later. It is the same codebase with different env vars.

## Notes and limits
- The site must allow being framed by the CMS origin. Don't send `X-Frame-Options: DENY`, or allow the CMS in `frame-ancestors`.
- Cookie-authenticated API calls are only accepted from the CMS origin and `CORS_ORIGINS` (CSRF protection).
- Edit mode only activates inside the CMS iframe. Visitors never load editing code with React; for the script tag, the overlay is part of the same 15 KB bundle.
