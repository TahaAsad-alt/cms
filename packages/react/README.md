# @cms/react
React / Next.js bindings.

```tsx
// app/page.tsx (server)
import { CmsProvider } from '@cms/react'
import { getCmsContent } from '@cms/react/server'
const content = await getCmsContent({ cmsUrl, site: 'my-site' }, '/')
return <CmsProvider content={content} path="/">…</CmsProvider>

// any section (client)
import { Text, Img, CmsLink, List, keyScope } from '@cms/react'
const k = keyScope(prefix)            // prefix = "home.hero"
<Text k={k('title')}>Default title</Text>
```
Peer dependency: `react >= 18`.
