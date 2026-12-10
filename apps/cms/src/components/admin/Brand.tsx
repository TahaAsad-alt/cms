import React from 'react'
import { brand } from '../../lib/brand'

/** Square brand mark: the client's logo if configured, else their initial. */
export function BrandMark({ size = 32 }: { size?: number }) {
  if (brand.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={brand.logoUrl} alt="" width={size} height={size} className="cms-brand-mark" style={{ objectFit: 'contain' }} />
  }
  return (
    <span className="cms-brand-mark" style={{ width: size, height: size, fontSize: size * 0.5 }} aria-hidden>
      {brand.name.charAt(0)}
    </span>
  )
}

/** Login screen logo (admin.components.graphics.Logo). */
export function BrandLogo() {
  return (
    <div className="cms-brand-logo">
      <BrandMark size={44} />
      <span>{brand.name}</span>
    </div>
  )
}

/** Small icon used in the admin header (admin.components.graphics.Icon). */
export function BrandIcon() {
  return <BrandMark size={26} />
}
