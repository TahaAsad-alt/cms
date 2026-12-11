/**
 * Send one test email through the configured SMTP transport.
 *   EMAIL_TO=you@example.com npm run email:test
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const to = process.env.EMAIL_TO
if (!to) throw new Error('Set EMAIL_TO to the address that should receive the test email')
if (!process.env.SMTP_HOST) throw new Error('SMTP_HOST is not set: emails would only be printed to the log')

const payload = await getPayload({ config })
await payload.sendEmail({
  to,
  subject: 'CMS email test',
  html: '<p>SMTP works: invites and password resets will be delivered.</p>',
})
payload.logger.info(`Test email sent to ${to} via ${process.env.SMTP_HOST}`)
process.exit(0)
