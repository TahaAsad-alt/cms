/**
 * White-label settings. Set these per deployment (e.g. one CMS instance per client)
 * so the admin shows the client's name and logo instead of ours.
 */
export const brand = {
  name: process.env.CMS_BRAND_NAME || 'Content Studio',
  /** Square logo image URL (optional). Falls back to the first letter of the name. */
  logoUrl: process.env.CMS_BRAND_LOGO_URL || '',
  /** Where "Support" in the sidebar points: a URL or mailto:. Hidden when empty. */
  supportUrl: process.env.CMS_SUPPORT_URL || '',
}
