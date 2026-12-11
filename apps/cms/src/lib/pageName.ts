import { GLOBAL_PATH } from '@cms/protocol'
import { translator } from '../i18n'

/** "/" -> "Home", "/about-us" -> "About us", "/news/2024" -> "2024 (news)" */
export function pageName(path: string | undefined, lang?: string) {
  const t = translator(lang)
  if (!path || path === '/') return t('page.home')
  if (path === GLOBAL_PATH) return t('page.global')
  const segs = path.split('/').filter(Boolean).map((x) => decodeURIComponent(x).replace(/[-_]+/g, ' '))
  const last = segs.pop() ?? ''
  const name = last.charAt(0).toUpperCase() + last.slice(1)
  return segs.length ? `${name} (${segs.join(' / ')})` : name
}
