'use client'
import { useTranslation } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useTransition } from 'react'
import { asLang, languageNames, languages, type Lang } from '../../i18n'
import { useT } from '../../i18n/client'

/** Compact language picker for the sidebar: EN · ES · NL. Remembered per browser. */
export function LanguageSwitch() {
  const { switchLanguage, i18n } = useTranslation()
  const t = useT()
  const router = useRouter()
  const [pending, start] = useTransition()
  const current = asLang(i18n?.language)
  const pick = (l: Lang) =>
    start(async () => {
      if (l === current) return
      await switchLanguage?.(l)
      router.refresh() // re-render server parts (sidebar, dashboard) in the new language
    })
  return (
    <div className="cms-lang" role="group" aria-label={t('common.language')} data-pending={pending || undefined}>
      {languages.map((l) => (
        <button key={l} type="button" className={l === current ? 'is-on' : ''} aria-pressed={l === current} title={languageNames[l]} onClick={() => pick(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
