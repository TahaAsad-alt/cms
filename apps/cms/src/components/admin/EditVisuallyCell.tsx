'use client'
import Link from 'next/link'
import React from 'react'
import { useT } from '../../i18n/client'

type Row = { site?: string | number | { id: string | number }; path?: string }

/** List-view column: jump straight from the pages table into the visual editor. */
export function EditVisuallyCell({ rowData }: { rowData?: Row }) {
  const t = useT()
  const site = rowData?.site && typeof rowData.site === 'object' ? rowData.site.id : rowData?.site
  if (!site || !rowData?.path) return null
  const href = `/admin/visual-editor?site=${site}&path=${encodeURIComponent(rowData.path === '__global' ? '/' : rowData.path)}`
  return (
    <Link href={href} className="cms-pill-btn" onClick={(e) => e.stopPropagation()}>
      {t('page.editVisually')}
    </Link>
  )
}
