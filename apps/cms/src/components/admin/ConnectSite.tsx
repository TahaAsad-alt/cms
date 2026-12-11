'use client'
import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import React, { useState } from 'react'
import { useT } from '../../i18n/client'
import { Icon } from './icons'

/**
 * "Connect this website" (Websites → a site, sidebar). Everything a developer needs to plug any
 * website into this CMS: no CMS code changes, just these values.
 */
export function ConnectSite() {
  const t = useT()
  const { id } = useDocumentInfo()
  const slug = useFormFields(([f]) => f.slug?.value) as string | undefined
  const secret = useFormFields(([f]) => f.revalidateSecret?.value) as string | undefined
  const cms = typeof window !== 'undefined' ? window.location.origin : ''
  if (!id || !slug) return <p className="cms-muted" style={{ fontSize: 13 }}>{t('connect.saveFirst')}</p>

  const env = [`CMS_URL=${cms}`, `CMS_SITE=${slug}`, `CMS_REVALIDATE_SECRET=${secret || '…'}`].join('\n')
  const tag = `<script src="${cms}/sdk/cms.js"\n  data-cms-url="${cms}" data-site="${slug}" defer></script>`

  return (
    <div className="cms-connect">
      <h4>{t('connect.title')}</h4>
      <p className="cms-muted">{t('connect.hint')}</p>
      <Snippet label={t('connect.react')} code={env} />
      <Snippet label={t('connect.html')} code={tag} />
    </div>
  )
}

function Snippet({ label, code }: { label: string; code: string }) {
  const t = useT()
  const [copied, setCopied] = useState(false)
  return (
    <div className="cms-connect__snippet">
      <div className="cms-connect__bar">
        <span>{label}</span>
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(code).then(() => (setCopied(true), setTimeout(() => setCopied(false), 1600)))}
        >
          <Icon name={copied ? 'check' : 'copy'} size={13} /> {copied ? t('connect.copied') : t('connect.copy')}
        </button>
      </div>
      <pre>{code}</pre>
    </div>
  )
}
