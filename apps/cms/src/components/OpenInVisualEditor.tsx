'use client'
import { useFormFields } from '@payloadcms/ui'
import React from 'react'

export function OpenInVisualEditor() {
  const site = useFormFields(([fields]) => fields.site?.value) as string | number | undefined
  const path = useFormFields(([fields]) => fields.path?.value) as string | undefined
  if (!site || !path || path === '__global') return null
  const href = `/admin/visual-editor?site=${encodeURIComponent(String(site))}&path=${encodeURIComponent(path)}`
  return (
    <a href={href} className="btn btn--style-primary btn--size-medium" style={{ display: 'block', textAlign: 'center', marginBottom: 24 }}>
      Open in Visual Editor
    </a>
  )
}
