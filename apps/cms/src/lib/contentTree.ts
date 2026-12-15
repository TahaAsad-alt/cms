import type { ContentMap, ContentValue, DiscoveredEntry } from '@cms/protocol'
import type { T } from '../i18n'

/**
 * Turns flat content keys (e.g. `home.champions.cards.genes.title`) into a tree that mirrors the page:
 * Section → (group) → List → Item → Field, with plain-language names. Pure functions, no React:
 * used by the visual editor's content tree and by the mobile app.
 */

export type TreeNode = {
  id: string // full key prefix
  seg: string // last key segment
  entry?: DiscoveredEntry
  children: Map<string, TreeNode>
  order: number // first position on the page
  isItem?: boolean // a child of a list
}
type Node = TreeNode
/** Common field names from code keys, in plain words per dashboard language. Unknown names are humanized. */
const WORDS: Record<string, [string, string, string]> = {
  title: ['Title', 'Título', 'Titel'],
  titleA: ['Title (part 1)', 'Título (parte 1)', 'Titel (deel 1)'],
  titleB: ['Title (part 2)', 'Título (parte 2)', 'Titel (deel 2)'],
  subtitle: ['Subtitle', 'Subtítulo', 'Ondertitel'],
  heading: ['Heading', 'Encabezado', 'Kop'],
  eyebrow: ['Small heading', 'Antetítulo', 'Bovenkop'],
  body: ['Body text', 'Texto', 'Tekst'],
  text: ['Text', 'Texto', 'Tekst'],
  lead: ['Intro', 'Introducción', 'Intro'],
  intro: ['Intro', 'Introducción', 'Intro'],
  description: ['Description', 'Descripción', 'Beschrijving'],
  cta: ['Button', 'Botón', 'Knop'],
  button: ['Button', 'Botón', 'Knop'],
  link: ['Link', 'Enlace', 'Link'],
  links: ['Links', 'Enlaces', 'Links'],
  href: ['Link', 'Enlace', 'Link'],
  label: ['Label', 'Etiqueta', 'Label'],
  tag: ['Label', 'Etiqueta', 'Label'],
  image: ['Image', 'Imagen', 'Afbeelding'],
  img: ['Image', 'Imagen', 'Afbeelding'],
  photo: ['Photo', 'Foto', 'Foto'],
  background: ['Background image', 'Imagen de fondo', 'Achtergrondafbeelding'],
  bg: ['Background image', 'Imagen de fondo', 'Achtergrondafbeelding'],
  logo: ['Logo', 'Logo', 'Logo'],
  logos: ['Logos', 'Logos', 'Logo’s'],
  icon: ['Icon', 'Icono', 'Icoon'],
  caption: ['Caption', 'Pie de foto', 'Bijschrift'],
  number: ['Number', 'Número', 'Getal'],
  num: ['Number', 'Número', 'Getal'],
  name: ['Name', 'Nombre', 'Naam'],
  meta: ['Details', 'Detalles', 'Details'],
  date: ['Date', 'Fecha', 'Datum'],
  author: ['Author', 'Autor', 'Auteur'],
  quote: ['Quote', 'Cita', 'Citaat'],
  items: ['Items', 'Elementos', 'Onderdelen'],
  cards: ['Cards', 'Tarjetas', 'Kaarten'],
  articles: ['Articles', 'Artículos', 'Artikelen'],
  episodes: ['Episodes', 'Episodios', 'Afleveringen'],
  platforms: ['Platforms', 'Plataformas', 'Platformen'],
  nav: ['Navigation', 'Navegación', 'Navigatie'],
  menu: ['Menu', 'Menú', 'Menu'],
  socials: ['Social media', 'Redes sociales', 'Sociale media'],
  map: ['Map', 'Mapa', 'Kaart'],
  email: ['Email', 'Correo', 'E-mail'],
  phone: ['Phone', 'Teléfono', 'Telefoon'],
  address: ['Address', 'Dirección', 'Adres'],
  copyright: ['Copyright', 'Copyright', 'Copyright'],
  header: ['Header', 'Cabecera', 'Header'],
  footer: ['Footer', 'Pie de página', 'Footer'],
  hero: ['Hero (top of the page)', 'Portada (parte superior)', 'Hero (bovenaan de pagina)'],
}
const LANG_INDEX: Record<string, number> = { en: 0, es: 1, nl: 2 }

/** All known field names in one language (sent to the on-page overlay for its hover labels). */
export const fieldWords = (lang = 'en'): Record<string, string> =>
  Object.fromEntries(Object.entries(WORDS).map(([k, w]) => [k, w[LANG_INDEX[lang] ?? 0]]))

/** `titleA` → "Title (part 1)", `film_thumb` → "Film thumb", `cta` → "Button" (in the given language) */
export function humanizeSeg(seg: string, lang = 'en'): string {
  const s = seg.replace(/\[(\d+)\]/g, ' $1')
  const w = WORDS[s]
  if (w) return w[LANG_INDEX[lang] ?? 0]
  const words = s
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function previewValue(v?: ContentValue, t?: T): string {
  if (!v) return ''
  switch (v.type) {
    case 'text':
      return v.value
    case 'richText':
      return v.value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    case 'link':
      return `${v.label ? v.label + ' → ' : ''}${v.href}`
    case 'image':
      return v.alt || v.src.split('/').pop() || ''
    case 'list':
      return t ? (v.items.length === 1 ? t('tree.item') : t('tree.items', { n: v.items.length })) : `${v.items.length} items`
  }
}

/** Friendly names per key prefix, set on the Site (`home.badideas` → "Bad Ideas podcast"). */
export type Names = Record<string, string>

const TITLE_FIELDS = ['title', 'titleA', 'name', 'label', 'heading', 'tag', 'num', 'number']

export function buildTree(entries: DiscoveredEntry[]) {
  const root: Node = { id: '', seg: '', children: new Map(), order: 0 }
  const listKeys = new Set(entries.filter((e) => e.type === 'list').map((e) => e.key))
  entries.forEach((e, i) => {
    const segs = e.key.split('.')
    // lists are announced before their contents; rank them by their contents instead
    const rank = e.type === 'list' ? Number.MAX_SAFE_INTEGER : i
    let node = root
    let prefix = ''
    for (let d = 0; d < segs.length; d++) {
      const seg = segs[d]
      // the first segment is the page scope (home / global); sections start at the second
      if (d === 0) {
        prefix = seg
        continue
      }
      prefix = `${prefix}.${seg}`
      // sections are keyed by scope too, so home.hero and global.hero stay apart
      const mapKey = d === 1 ? prefix : seg
      let child = node.children.get(mapKey)
      if (!child) {
        child = { id: prefix, seg, children: new Map(), order: rank, isItem: listKeys.has(node.id) }
        node.children.set(mapKey, child)
      }
      child.order = Math.min(child.order, rank)
      node = child
    }
    node.entry = e
  })
  return root
}

export const leaves = (n: Node): DiscoveredEntry[] => [...(n.entry ? [n.entry] : []), ...[...n.children.values()].flatMap(leaves)]

/** Resolve the human path of a key, e.g. "Champions › Cards › “Genes…” › Title". */
export function describeKey(key: string, entries: DiscoveredEntry[], content: ContentMap, names: Names = {}, lang = 'en'): string[] {
  const tree = buildTree(entries)
  const all = key.split('.')
  const out: string[] = []
  let node: Node | undefined = tree
  for (let d = 1; d < all.length; d++) {
    const seg = all[d]
    node = node?.children.get(d === 1 ? `${all[0]}.${seg}` : seg)
    if (!node) {
      out.push(humanizeSeg(seg, lang))
      continue
    }
    out.push(node.isItem ? itemTitle(node, content, lang) : names[node.id] ?? humanizeSeg(seg, lang))
  }
  return out
}

export function itemTitle(n: Node, content: ContentMap, lang = 'en') {
  const text = (f: string) => {
    const c = n.children.get(f)?.entry
    const v = c ? content[c.key] ?? c.value : undefined
    return v?.type === 'text' ? v.value.trim() : ''
  }
  // headings split over two keys (titleA + titleB) read as one title
  const split = [text('titleA'), text('titleB')].filter(Boolean).join(' ')
  if (split) return split.length > 42 ? split.slice(0, 40) + '…' : split
  for (const f of TITLE_FIELDS) {
    const c = n.children.get(f)
    const v = c?.entry ? content[c.entry.key] ?? c.entry.value : undefined
    const t = previewValue(v)
    if (t && v?.type !== 'image' && v?.type !== 'list') return t.length > 42 ? t.slice(0, 40) + '…' : t
  }
  return humanizeSeg(n.seg, lang)
}

export function sortedChildren(n: Node, content: ContentMap): Node[] {
  const kids = [...n.children.values()]
  const listValue = n.entry?.type === 'list' ? ((content[n.entry.key] ?? n.entry.value) as Extract<ContentValue, { type: 'list' }>) : undefined
  if (listValue) {
    // items follow the list's current order (reordering in the page reorders the tree)
    const pos = new Map(listValue.items.map((it, i) => [it.id, i]))
    return kids.sort((a, b) => (pos.get(a.seg) ?? 1e9) - (pos.get(b.seg) ?? 1e9) || a.order - b.order)
  }
  return kids.sort((a, b) => a.order - b.order)
}
