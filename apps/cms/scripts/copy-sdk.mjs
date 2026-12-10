// Serves the drop-in SDK script at <cms>/sdk/cms.js for non-React sites.
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url))
mkdirSync(resolve(here, '../public/sdk'), { recursive: true })
copyFileSync(resolve(here, '../../../packages/core/dist/cms.js'), resolve(here, '../public/sdk/cms.js'))
console.log('copied sdk -> public/sdk/cms.js')
