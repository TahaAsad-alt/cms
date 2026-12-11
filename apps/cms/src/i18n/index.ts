import { languages, messages, type Lang, type MessageKey } from './messages'

export { languageNames, languages, type Lang, type MessageKey } from './messages'

export const asLang = (l?: string | null): Lang => ((languages as readonly string[]).includes(l ?? '') ? (l as Lang) : 'en')

export type T = (key: MessageKey, vars?: Record<string, string | number>) => string

/** Translator for one language. Missing strings fall back to English. */
export function translator(lang?: string | null): T {
  const dict = messages[asLang(lang)]
  return (key, vars) => {
    let s: string = dict[key] ?? messages.en[key] ?? key
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
    return s
  }
}

/** The same label in every dashboard language, for Payload's config (collection and field labels). */
export const all = (key: MessageKey): Record<Lang, string> =>
  Object.fromEntries(languages.map((l) => [l, messages[l][key]])) as Record<Lang, string>

/** "3 min ago" in the right language. */
export function timeAgo(t: T, d?: string | null) {
  if (!d) return '—'
  const s = (Date.now() - new Date(d).getTime()) / 1000
  if (s < 60) return t('common.justNow')
  if (s < 3600) return t('common.minAgo', { n: Math.floor(s / 60) })
  if (s < 86400) return t('common.hAgo', { n: Math.floor(s / 3600) })
  return t('common.dAgo', { n: Math.floor(s / 86400) })
}

/** An inline label in every dashboard language: L('Page', 'Página', 'Pagina'). */
export const L = (en: string, es: string, nl: string): Record<Lang, string> => ({ en, es, nl })
