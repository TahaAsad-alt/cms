// Packs the SDK packages into versioned tarballs in ./release.
// A site outside this repo installs them with:  npm i ./vendor/cms-react-0.1.0.tgz
// (or, once a registry is set up, `npm publish` each package and use plain versions).
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const out = resolve('release')
mkdirSync(out, { recursive: true })
for (const pkg of ['protocol', 'core', 'react']) {
  const file = execFileSync('npm', ['pack', '--pack-destination', out], { cwd: resolve('packages', pkg), shell: true }).toString().trim().split('\n').pop()
  console.log(`release/${file}`)
}
