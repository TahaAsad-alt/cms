'use client'
import { CmsLink } from '@cms/react'
import styles from './CtaPill.module.css'

export type CtaPillProps = {
  /** CMS key of the link (label + url are editable) */
  k: string
  href: string
  children: string
  /** arrow-circle svg asset for this variant (downloaded from Figma) */
  arrowSrc?: string
  /** pill background, e.g. var(--coral-dark) */
  color?: string
  /** pill text color */
  textColor?: string
  className?: string
}

/** "CTA v6" from the design: round arrow + pill label, editable label/url. */
export function CtaPill({ k, href, children, arrowSrc = '/assets/ui/arrow-circle.svg', color = 'var(--coral-dark)', textColor = 'var(--cream)', className }: CtaPillProps) {
  return (
    <CmsLink
      k={k}
      href={href}
      className={`${styles.cta} ${className ?? ''}`}
      style={{ ['--pill' as string]: color, ['--pill-text' as string]: textColor }}
      before={<img src={arrowSrc} alt="" width={48} height={48} className={styles.arrow} />}
      labelClassName={`${styles.pill} button-text`}
    >
      {children}
    </CmsLink>
  )
}
