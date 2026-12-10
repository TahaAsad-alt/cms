'use client'
import { ATTR } from '@cms/core'
import { sanitizeHtml, type ImageValue, type LinkValue, type ListItemRef, type ListValue, type RichTextValue, type TextValue } from '@cms/protocol'
import React, { createContext, useContext } from 'react'
import { useCmsValue } from './context'

type AsProp = { as?: React.ElementType }
type Base = { k: string; label?: string; className?: string; style?: React.CSSProperties; id?: string }

/** Keys inside <List> render functions are relative to the item ("title" -> "list.<id>.title"). */
const ScopeContext = createContext<string>('')
function useKey(k: string) {
  const scope = useContext(ScopeContext)
  return scope && !k.includes('.') ? `${scope}.${k}` : scope && k.startsWith('./') ? `${scope}.${k.slice(2)}` : k
}

const attrs = (key: string, type: string, label?: string) => ({ [ATTR.key]: key, [ATTR.type]: type, ...(label ? { [ATTR.label]: label } : {}) })

// ---------------------------------------------------------------- Text
export type TextProps = Base & AsProp & { children?: string } & Omit<React.HTMLAttributes<HTMLElement>, 'children'>
/** Editable plain text. `children` is the default value used until edited in the CMS. */
export function Text({ k, as: Tag = 'span', children = '', label, ...rest }: TextProps) {
  const key = useKey(k)
  const v = useCmsValue<TextValue>(key)
  return (
    <Tag {...rest} {...attrs(key, 'text', label)} suppressContentEditableWarning>
      {v?.value ?? children}
    </Tag>
  )
}

// ---------------------------------------------------------------- RichText
export type RichTextProps = Base & AsProp & { html?: string; children?: string } & Omit<React.HTMLAttributes<HTMLElement>, 'children' | 'dangerouslySetInnerHTML'>
/** Editable formatted text (bold, italic, links, line breaks). */
export function RichText({ k, as: Tag = 'div', html, children, label, ...rest }: RichTextProps) {
  const key = useKey(k)
  const v = useCmsValue<RichTextValue>(key)
  const value = sanitizeHtml(v?.value ?? html ?? children ?? '')
  return <Tag {...rest} {...attrs(key, 'richText', label)} suppressContentEditableWarning dangerouslySetInnerHTML={{ __html: value }} />
}

// ---------------------------------------------------------------- Img
export type ImgProps = Base & Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> & { src: string; mobileSrc?: string }
/** Editable image. Supports an optional mobile art-direction image. */
export function Img({ k, src, alt = '', mobileSrc, label, ...rest }: ImgProps) {
  const key = useKey(k)
  const v = useCmsValue<ImageValue>(key)
  const img = (
    <img
      {...rest}
      {...attrs(key, 'image', label)}
      src={v?.src || src}
      alt={v?.alt ?? alt}
      srcSet={v ? v.srcSet : rest.srcSet}
    />
  )
  const mobile = v ? v.mobileSrc : mobileSrc
  if (!mobile) return img
  return (
    <picture style={{ display: 'contents' }}>
      <source media="(max-width: 767px)" srcSet={mobile} data-cms-mobile="" />
      {img}
    </picture>
  )
}

// ---------------------------------------------------------------- Bg
export type BgProps = Base & AsProp & { src: string; children?: React.ReactNode } & React.HTMLAttributes<HTMLElement>
/** Element with an editable background image. */
export function Bg({ k, src, as: Tag = 'div', style, label, children, ...rest }: BgProps) {
  const key = useKey(k)
  const v = useCmsValue<ImageValue>(key)
  const url = v?.src || src
  return (
    <Tag {...rest} {...attrs(key, 'image', label)} {...{ [ATTR.src]: url, [ATTR.bg]: '' }} style={{ ...style, backgroundImage: url ? `url("${url}")` : undefined }}>
      {children}
    </Tag>
  )
}

// ---------------------------------------------------------------- CmsLink
export type CmsLinkProps = Base &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'children'> & {
    href: string
    /** default label */
    children?: string
    before?: React.ReactNode
    after?: React.ReactNode
    labelClassName?: string
  }
/** Editable link / button: label, URL and "open in new tab". Icons go in before/after. */
export function CmsLink({ k, href, children, before, after, label, labelClassName, ...rest }: CmsLinkProps) {
  const key = useKey(k)
  const v = useCmsValue<LinkValue>(key)
  const newTab = v ? v.newTab : rest.target === '_blank'
  return (
    <a {...rest} {...attrs(key, 'link', label)} href={v?.href ?? href} target={newTab ? '_blank' : undefined} rel={newTab ? 'noopener noreferrer' : rest.rel}>
      {before}
      {(children !== undefined || v?.label) && (
        <span {...{ [ATTR.linkLabel]: '' }} className={labelClassName}>
          {v?.label ?? children}
        </span>
      )}
      {after}
    </a>
  )
}

// ---------------------------------------------------------------- List
export type ListItem<D> = {
  id: string
  index: number
  /** default data for this item (from code); duplicated items inherit their base item's defaults */
  d: D
  /** absolute key for a field of this item */
  key: (field: string) => string
}

export type ListProps<D extends { id: string }> = Base &
  AsProp & {
    items: D[]
    children: (item: ListItem<D>) => React.ReactNode
  } & Omit<React.HTMLAttributes<HTMLElement>, 'children'>

/**
 * Editable repeatable group (cards, articles, logos...). Editors can reorder, duplicate and remove
 * items; the item markup always comes from code so the layout never changes.
 * Inside the render function, child keys may be relative: <Text k="title"/>  => "<list>.<id>.title".
 */
export function List<D extends { id: string }>({ k, items, children, as: Tag = 'div', label, ...rest }: ListProps<D>) {
  const key = useKey(k)
  const v = useCmsValue<ListValue>(key)
  const byId = new Map(items.map((d) => [d.id, d]))
  const refs: ListItemRef[] = v?.items ?? items.map((d) => ({ id: d.id }))
  return (
    <Tag {...rest} {...{ [ATTR.list]: key }} {...(label ? { [ATTR.label]: label } : {})}>
      {refs.map((ref, index) => {
        const d = byId.get(ref.id) ?? byId.get(ref.base ?? '') ?? items[0]
        if (!d) return null
        const prefix = `${key}.${ref.id}`
        return (
          <ScopeContext.Provider key={ref.id} value={prefix}>
            <ListItemWrap id={ref.id}>{children({ id: ref.id, index, d, key: (f) => `${prefix}.${f}` })}</ListItemWrap>
          </ScopeContext.Provider>
        )
      })}
    </Tag>
  )
}

/** Marks the item's root element with data-cms-item (the first element child). */
function ListItemWrap({ id, children }: { id: string; children: React.ReactNode }) {
  const only = React.Children.only(children) as React.ReactElement<Record<string, unknown>>
  return React.cloneElement(only, { [ATTR.item]: id })
}
