/**
 * npm run seed
 * Creates the first admin user and the pilot "We Planet" site (idempotent).
 * Override with SEED_EMAIL / SEED_PASSWORD / SEED_SITE_URL.
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })

const email = process.env.SEED_EMAIL || 'admin@example.com'
const password = process.env.SEED_PASSWORD || 'admin12345'
const siteUrl = process.env.SEED_SITE_URL || 'http://localhost:3001'

const users = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1 })
if (!users.docs.length) {
  await payload.create({ collection: 'users', data: { email, password, name: 'Admin', role: 'admin' } })
  payload.logger.info(`Created admin ${email} / ${password}  (change this password!)`)
} else payload.logger.info(`Admin ${email} already exists`)

const sites = await payload.find({ collection: 'sites', where: { slug: { equals: 'weplanet' } }, limit: 1 })
if (!sites.docs.length) {
  await payload.create({
    collection: 'sites',
    data: {
      name: 'We Planet',
      slug: 'weplanet',
      previewUrl: siteUrl,
      revalidateUrl: `${siteUrl}/api/cms-revalidate`,
      revalidateSecret: process.env.SEED_REVALIDATE_SECRET || 'dev-revalidate-secret',
    },
  })
  payload.logger.info('Created site "weplanet"')
} else payload.logger.info('Site "weplanet" already exists')

process.exit(0)
