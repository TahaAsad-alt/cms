import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { en } from '@payloadcms/translations/languages/en'
import { es } from '@payloadcms/translations/languages/es'
import { nl } from '@payloadcms/translations/languages/nl'
import { s3Storage } from '@payloadcms/storage-s3'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import path from 'path'
import { buildConfig, type Plugin } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Registries } from './collections/Registries'
import { Sites } from './collections/Sites'
import { Users } from './collections/Users'
import { contentEndpoint } from './endpoints/content'
import { emailStatusEndpoint, inviteEndpoint, resendInviteEndpoint } from './endpoints/invite'
import { registryGet, registryPost } from './endpoints/registry'
import { brand } from './lib/brand'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const dbUrl = process.env.DATABASE_URL || 'file:./cms.db'
// Postgres (Neon on Vercel) uses versioned migrations in src/migrations, run by `payload migrate`
// during the Vercel build. Local SQLite keeps auto-pushing the schema in dev.
const db = dbUrl.startsWith('postgres')
  ? postgresAdapter({ pool: { connectionString: dbUrl }, migrationDir: path.resolve(dirname, 'migrations'), push: false })
  : sqliteAdapter({ client: { url: dbUrl }, migrationDir: path.resolve(dirname, 'migrations-sqlite') })

const plugins: Plugin[] = []
// Media storage: Vercel Blob when its token is set (Vercel deploys), else S3, else local disk.
// The Blob plugin is always registered (disabled without a token) so the generated admin
// import map is the same in local dev and on Vercel.
plugins.push(
  vercelBlobStorage({
    enabled: !!process.env.BLOB_READ_WRITE_TOKEN,
    // keep the plugin's columns in the schema even when disabled, so migrations match prod
    alwaysInsertFields: true,
    collections: { media: true },
    token: process.env.BLOB_READ_WRITE_TOKEN || '',
    // upload straight from the browser, so files above the 4.5 MB serverless body limit work
    clientUploads: true,
  }),
)
if (!process.env.BLOB_READ_WRITE_TOKEN && process.env.S3_BUCKET) {
  plugins.push(
    s3Storage({
      collections: {
        media: process.env.S3_PUBLIC_URL
          ? { generateFileURL: ({ filename, prefix }) => `${process.env.S3_PUBLIC_URL}/${prefix ? prefix + '/' : ''}${filename}` }
          : true,
      },
      bucket: process.env.S3_BUCKET,
      config: {
        region: process.env.S3_REGION || 'us-east-1',
        endpoint: process.env.S3_ENDPOINT || undefined,
        forcePathStyle: !!process.env.S3_ENDPOINT,
        credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID || '', secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '' },
      },
    }),
  )
}

// Invites and password resets. Without SMTP, Payload prints emails to the server log.
const email = process.env.SMTP_HOST
  ? nodemailerAdapter({
      defaultFromAddress: process.env.SMTP_FROM || 'no-reply@example.com',
      defaultFromName: brand.name,
      transportOptions: {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      },
    })
  : undefined

const corsOrigins = (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ` · ${brand.name}` },
    theme: 'light',
    components: {
      Nav: '/components/admin/Nav#CmsNav',
      graphics: { Logo: '/components/admin/Brand#BrandLogo', Icon: '/components/admin/Brand#BrandIcon' },
      views: {
        dashboard: { Component: '/components/admin/Dashboard#CmsDashboard' },
        visualEditor: { Component: '/views/VisualEditor/index#VisualEditorView', path: '/visual-editor', meta: { title: 'Editor' } },
      },
    },
  },
  // Dashboard languages: each person picks theirs in the sidebar (or My account). English is the fallback.
  i18n: { supportedLanguages: { en, es, nl }, fallbackLanguage: 'en' },
  collections: [Pages, Media, Sites, Users, Registries],
  endpoints: [contentEndpoint, registryGet, registryPost, inviteEndpoint, resendInviteEndpoint, emailStatusEndpoint],
  editor: lexicalEditor(),
  email,
  secret: process.env.PAYLOAD_SECRET || '',
  cors: corsOrigins,
  csrf: corsOrigins,
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db,
  sharp,
  plugins,
})
