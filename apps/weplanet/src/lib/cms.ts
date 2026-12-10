import type { CmsConfig } from '@cms/core'

export const cms: CmsConfig = {
  cmsUrl: process.env.CMS_URL || 'http://localhost:3000',
  site: process.env.CMS_SITE || 'weplanet',
}
