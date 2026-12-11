/**
 * npm run import:local -w @cms/admin
 *
 * Copies a site from the local SQLite database (apps/cms/cms.db) into the database that
 * DATABASE_URL points at (e.g. Neon). Idempotent: existing records are left alone.
 *
 *   DATABASE_URL       target Postgres
 *   IMPORT_SITE        slug of the website to copy (required)
 *   SITE_URL           public URL of that site in production (preview + revalidate webhook)
 *   REVALIDATE_SECRET  shared secret for the site's revalidate webhook
 *   ADMIN_EMAIL        first admin of the new database (default: admin@example.com)
 *   ADMIN_PASSWORD     required: its password
 */
import { createClient } from '@libsql/client'
import config from '@payload-config'
import { getPayload } from 'payload'

const need = (name: string) => {
  const v = process.env[name]
  if (!v) throw new Error(`${name} is required`)
  return v
}

const slug = process.env.IMPORT_SITE
if (!slug) throw new Error('Set IMPORT_SITE to the slug of the website to copy')
const siteUrl = need('SITE_URL').replace(/\/$/, '')
const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com'
const adminPassword = need('ADMIN_PASSWORD')
const revalidateSecret = need('REVALIDATE_SECRET')

const src = createClient({ url: process.env.SQLITE_URL || 'file:./cms.db' })
const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[import] ${m}`)

// ---- admin
const admins = await payload.find({ collection: 'users', where: { email: { equals: adminEmail } }, limit: 1 })
if (!admins.docs.length) {
  await payload.create({ collection: 'users', data: { email: adminEmail, password: adminPassword, name: 'Admin', role: 'admin' } })
  log(`created admin ${adminEmail}`)
} else log(`admin ${adminEmail} exists`)

// ---- site
const local = (await src.execute({ sql: 'select id, name, slug from sites where slug = ?', args: [slug] })).rows[0]
if (!local) throw new Error(`site "${slug}" not found in the SQLite database`)
const found = await payload.find({ collection: 'sites', where: { slug: { equals: slug } }, limit: 1 })
const site =
  found.docs[0] ??
  (await payload.create({
    collection: 'sites',
    data: { name: String(local.name), slug, previewUrl: siteUrl, revalidateUrl: `${siteUrl}/api/cms-revalidate`, revalidateSecret },
  }))
log(`site ${slug} -> id ${site.id}`)

// ---- registries (auto-registered keys that power the form view)
const regs = (await src.execute({ sql: 'select path, entries from registries where site_id = ?', args: [local.id] })).rows
for (const r of regs) {
  const path = String(r.path)
  const exists = await payload.find({ collection: 'registries', where: { and: [{ site: { equals: site.id } }, { path: { equals: path } }] }, limit: 1 })
  if (exists.docs.length) continue
  await payload.create({ collection: 'registries', data: { site: site.id, path, entries: JSON.parse(String(r.entries)) } })
  log(`registry ${path}: ${JSON.parse(String(r.entries)).length} keys`)
}

// ---- pages: the published version first, then the latest draft on top of it
const pages = (await src.execute({ sql: 'select id, path, title from pages where site_id = ?', args: [local.id] })).rows
for (const p of pages) {
  const path = String(p.path)
  const exists = await payload.find({ collection: 'pages', where: { and: [{ site: { equals: site.id } }, { path: { equals: path } }] }, limit: 1, draft: true })
  if (exists.docs.length) continue
  const versions = (
    await src.execute({
      sql: `select version__status as status, version_content as content from _pages_v where parent_id = ? order by id desc`,
      args: [p.id],
    })
  ).rows
  const published = versions.find((v) => v.status === 'published')
  const latest = versions[0]
  const base = { site: site.id, path, title: p.title ? String(p.title) : undefined }
  let id: string | number | undefined
  if (published) {
    const doc = await payload.create({ collection: 'pages', data: { ...base, content: JSON.parse(String(published.content ?? '{}')), _status: 'published' } })
    id = doc.id
    log(`page ${path}: published`)
  }
  if (latest && latest.status === 'draft') {
    const content = JSON.parse(String(latest.content ?? '{}'))
    if (id) await payload.update({ collection: 'pages', id, data: { content }, draft: true })
    else await payload.create({ collection: 'pages', data: { ...base, content }, draft: true })
    log(`page ${path}: draft`)
  }
}

log('done')
process.exit(0)
