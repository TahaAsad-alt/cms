# @cms/core
Framework-agnostic SDK.

- `fetchContent({ cmsUrl, site }, path)` – published content for a page (never throws).
- `createStore`, `applyContent`, `autoBind` – bind content to `[data-cms-key]` elements.
- `@cms/core/editor` – the visual-editor overlay (loaded only inside the CMS editor iframe).
- `@cms/core/browser` – prebuilt `<script>` bundle (`window.CMS`) for plain HTML sites:

```html
<script src="https://cms.example.com/sdk/cms.js" data-cms-url="https://cms.example.com" data-site="my-site" defer></script>
```
