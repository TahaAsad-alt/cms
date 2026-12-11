// Serves the drop-in SDK script at <cms>/sdk/cms.js for non-React sites.
// Resolved through the @cms/core package (workspace or npm), not a relative folder path.
import { copyFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const src = createRequire(import.meta.url).resolve('@cms/core/browser')
mkdirSync(resolve(here, '../public/sdk'), { recursive: true })
copyFileSync(src, resolve(here, '../public/sdk/cms.js'))
console.log('copied sdk -> public/sdk/cms.js')
