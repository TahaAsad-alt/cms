/**
 * Drop-in script for any website:
 *   <script src="https://cms.example.com/sdk/cms.js" data-cms-url="https://cms.example.com" data-site="my-site" defer></script>
 */
import * as CMS from './index'
import { startEditor } from './editor/overlay'

declare global {
  interface Window {
    CMS: typeof CMS & { startEditor: typeof startEditor }
  }
}
window.CMS = { ...CMS, startEditor }

const script = document.currentScript as HTMLScriptElement | null
const cmsUrl = script?.dataset.cmsUrl
const site = script?.dataset.site
if (cmsUrl && site && script?.dataset.auto !== 'false') {
  const run = () => CMS.autoBind({ cmsUrl, site, path: script?.dataset.path, editorOrigin: script?.dataset.editorOrigin })
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run)
  else run()
}
