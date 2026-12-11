/**
 * npm run seed
 * Creates the first admin user, and optionally a first website (idempotent).
 *   SEED_EMAIL / SEED_PASSWORD           admin login (default admin@example.com / admin12345)
 *   SEED_SITE_SLUG + SEED_SITE_NAME      a website to create, e.g. my-site / "My site" (skipped when unset)
 *   SEED_SITE_URL                        its address (default http://localhost:3001)
 *   SEED_REVALIDATE_SECRET               shared secret for its publish webhook
 * Nothing here is tied to a particular website: any site is added the same way, in Websites.
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })

const email = process.env.SEED_EMAIL || 'admin@example.com'
const password = process.env.SEED_PASSWORD || 'admin12345'

const users = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1 })
if (!users.docs.length) {
  await payload.create({ collection: 'users', data: { email, password, name: 'Admin', role: 'admin' } })
  payload.logger.info(`Created admin ${email} / ${password}  (change this password!)`)
} else payload.logger.info(`Admin ${email} already exists`)

const slug = process.env.SEED_SITE_SLUG
if (slug) {
  const siteUrl = process.env.SEED_SITE_URL || 'http://localhost:3001'
  const sites = await payload.find({ collection: 'sites', where: { slug: { equals: slug } }, limit: 1 })
  if (!sites.docs.length) {
    await payload.create({
      collection: 'sites',
      data: {
        name: process.env.SEED_SITE_NAME || slug,
        slug,
        previewUrl: siteUrl,
        revalidateUrl: `${siteUrl}/api/cms-revalidate`,
        revalidateSecret: process.env.SEED_REVALIDATE_SECRET || 'dev-revalidate-secret',
      },
    })
    payload.logger.info(`Created site "${slug}"`)
  } else payload.logger.info(`Site "${slug}" already exists`)
} else payload.logger.info('No SEED_SITE_SLUG: add websites in the admin under Websites')

process.exit(0)
