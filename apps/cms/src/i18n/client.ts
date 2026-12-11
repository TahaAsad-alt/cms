'use client'
import { useTranslation } from '@payloadcms/ui'
import { useMemo } from 'react'
import { asLang, translator } from './index'

/** Translator for client components, following the language the user picked in the dashboard. */
export function useT() {
  const { i18n } = useTranslation()
  const lang = asLang(i18n?.language)
  return useMemo(() => Object.assign(translator(lang), { lang }), [lang])
}
