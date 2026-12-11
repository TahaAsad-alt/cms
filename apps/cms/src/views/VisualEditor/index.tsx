import type { AdminViewServerProps } from 'payload'
import React from 'react'
import { VisualEditorApp, type SiteOption } from './VisualEditorApp'

export async function VisualEditorView({ initPageResult, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  if (!req.user) {
    return (
      <div style={{ padding: 48 }}>
        <p>
          Please <a href="/admin/login?redirect=%2Fadmin%2Fvisual-editor">log in</a> to use the visual editor.
        </p>
      </div>
    )
  }
  const sites = await req.payload.find({ collection: 'sites', user: req.user, overrideAccess: false, limit: 200, depth: 0, sort: 'name' })
  const options: SiteOption[] = sites.docs.map((s) => ({ id: s.id, name: s.name, slug: s.slug, previewUrl: s.previewUrl,
    sectionNames: Object.fromEntries((s.sectionNames ?? []).map((r) => [r.key, r.name])),
  }))
  const sp = (searchParams ?? {}) as Record<string, string | undefined>
  return <VisualEditorApp sites={options} initialSiteId={sp.site} initialPath={sp.path ?? '/'} />
}
