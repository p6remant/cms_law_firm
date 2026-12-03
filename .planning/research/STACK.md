# Technology Stack

**Project:** CMS Editor Media Library
**Researched:** 2026-12-03

## Recommendation

**No new runtime dependency is warranted.** Build the panel with the existing React 19, TypeScript, Tailwind CSS 4, Puck 0.24.1, and native browser APIs. The only implementation-level stack change is a small correction to the shared API client so `FormData` requests do not receive an application/json `Content-Type` header.

## Recommended Stack

### Core Framework

| Technology         | Version          | Purpose                                           | Why                                                                                                                                                                                                                                                  |
| ------------------ | ---------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@puckeditor/core` | 0.24.1 installed | Host the media-management panel inside the editor | Its public `Plugin` API provides a plugin rail entry and `render()` panel, which is the direct fit for a Media tab. Its existing overrides and plugin APIs are experimental, but the installed package declarations verify this integration surface. |
| React / React DOM  | 19.3.x           | Panel UI and state                                | Already the CMS framework; supports the native hooks needed for search, uploads, observers, and loading state.                                                                                                                                       |
| Tailwind CSS       | 4.3.5            | Gallery, panel, skeleton, responsive layout       | Existing utility classes can implement the responsive column layout and states; no CSS framework addition is needed.                                                                                                                                 |
| TypeScript         | 5.9.3            | API, state, and component contracts               | Zod 4.6.7 should validate the supplied media envelope and item fields against live responses before rendering.                                                                                                                                       |

### Data and Browser APIs

| Technology                                    | Purpose                                                            | When to Use                                                                                                                                                  |
| --------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Existing `apiClient` + `fetch`                | Authenticated media GET, multipart POST, DELETE, and token refresh | Use for all three supplied media endpoints; add the media endpoint constant and media API module.                                                            |
| `FormData` / `Blob` / `File`                  | Multipart upload body                                              | Append the selected file under the documented `file` field, plus documented metadata as required by the backend. Let the browser set the multipart boundary. |
| `IntersectionObserver`                        | Infinite loading sentinel                                          | Observe a bottom sentinel inside Puck's plugin scroll area and request the next server page once.                                                            |
| `HTMLImageElement.naturalWidth/naturalHeight` | Image dimensions fallback                                          | Use when the media response does not provide dimensions. Read dimensions after `load`, or from each rendered card image's `onLoad`.                          |
| `URLSearchParams`                             | Search and pagination query                                        | Preserve `search=` and append the backend's established `page`/`page_size` parameters only if returned as paginated pages.                                   |

### Installation

No package installation is recommended for this milestone.

## Puck Integration

Puck 0.24.1 should be integrated with a plugin:

```tsx
const mediaPlugin: Plugin = {
  name: 'media',
  label: 'Media',
  icon: <ImagesIcon />,
  render: () => <MediaLibraryPanel />,
};

<Puck
  /* existing props */
  plugins={[mediaPlugin]}
/>;
```

This is preferable to a header override or standalone route. Puck's public API verifies that `plugins` creates a rail entry and that `render` supplies the selected panel. The plugin name must remain globally unique.

The existing `Puck` call in `PuckEditor.tsx` is the sole place to register the plugin. The media panel does not need Puck `dispatch`, Puck data, or page mutations because the milestone is management-only. It should receive only `websiteId` if the API contract is website-scoped.

Puck's plugin and overrides APIs are explicitly marked experimental and can change. Limit integration to the documented plugin `name`, `label`, `icon`, `render`, and `plugins` prop; do not couple media code to Puck internals.

## Masonry Layout

Do not add a masonry package for the initial implementation.

Use responsive Tailwind columns as the cross-browser fallback:

```tsx
<div className="columns-2 gap-2 md:columns-3">
  {items.map((item) => (
    <article className="mb-2 break-inside-avoid">...</article>
  ))}
</div>
```

Native CSS Grid lanes (`display: grid-lanes`) is promising but is explicitly not Baseline and has limited availability, so it is not suitable as the production default today. CSS multi-column layout is widely available and delivers the requested visually staggered masonry-style result. It does not guarantee all-masonry ordering semantics across every browser, so if equal-row ordering becomes a requirement later, it would need a JS masonry implementation or a package decision based on measured browser support.

## Infinite Loading

Use `IntersectionObserver` for infinite loading. It is Baseline and widely available. Implement a stable sentinel with `root` set to Puck's scroll container when that container is identifiable; otherwise use `root: null` for the nearest viewport behavior. Guard every load with one in-flight flag, remove/replace the observer when the search or page state changes, and stop after `next` is null or an exhausted item count.

Do not add `@tanstack/react-virtual` directly. Puck itself depends on TanStack Virtual, but that dependency is transitive and not evidence of a need. The media panel has a modest server-paged card model, while virtualization would add complexity unless the API's loaded item count becomes large enough to measure as a performance problem.

Search should be debounced and reset pagination/page accumulation before sending `search=`. Existing repository patterns already debounce inquiry search and calculate paginated requests; the media feature can follow the same pattern without a new state library.

## Upload and Dimensions

Use native `File`, `FormData`, and `fetch`:

- Append the selected file to `FormData` under the documented `file` field, and include the documented `name`, `is_deleted`, and `deleted_at` metadata according to verified backend requiredness.
- Do not set `Content-Type: application/json` or `Content-Length`; the browser must set `multipart/form-data; boundary=...`.
- Update the existing `apiClient` header builder: if `fetchOptions.body instanceof FormData`, omit the JSON `Content-Type`.
- Keep bearer auth and automatic 401 refresh through `apiClient`.

Image dimensions should prefer backend fields if the list/upload response supplies width and height. If dimensions are absent, use `naturalWidth` and `naturalHeight` after load. Do not infer dimensions by using rendered CSS box width/height.

## Alternatives Considered

| Category         | Recommended                   | Alternative                               | Why Not                                                                                                                                                  |
| ---------------- | ----------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Puck panel       | Puck `plugins` / `render`     | Header override or standalone route       | Header override does not provide the far-left mini-sidebar tab; standalone route is outside Puck and conflicts with the management-only editor workflow. |
| Masonry          | CSS columns + Tailwind        | Native `grid-lanes`                       | Native syntax is experimental and not broadly/consistently available.                                                                                    |
| Masonry          | CSS columns                   | JS masonry package                        | No concrete need until measured browser support or ordering requirements demand deterministic placement.                                                 |
| Infinite loading | `IntersectionObserver`        | Scroll-event listener                     | Observer avoids repeated geometry reads and is the browser-native, widely supported mechanism.                                                           |
| Virtualization   | None initially                | TanStack Virtual dependency/direct import | Puck's transitive virtual dependency is insufficient reason; server pagination can keep rendered DOM bounded for the expected initial scope.             |
| Multipart upload | `FormData` + existing `fetch` | Upload library                            | One multipart POST does not justify progress, chunking, resumability, or drag/drop dependencies unless backend behavior requires them.                   |

## Compatibility Blockers

1. **Shared API client:** it currently sets `Content-Type: application/json` whenever a body exists. A multipart upload is an `instanceof FormData` and must bypass that default.
2. **Live API behavior:** the supplied list envelope and item fields are documented, including the `file` string and UUID `id`. Verify real responses and status codes, the usable URL semantics of `file`, multipart requiredness, and whether dimensions are available; dimensions are not shown in the supplied item shape.
3. **Puck plugin location:** Puck 0.24.1 provides plugin rail UI, but the exact visual style and mobile behavior of a fourth plugin may depend on existing Puck CSS/build. Verify in the installed app rather than assuming an internal selector.

## Installation

```bash
# No new dependencies for this milestone
```

## Sources

- Puck `<Puck>` API, installed package declarations and official docs: https://puckeditor.com/docs/editor/api-reference/components/puck
- Puck Plugin API: https://puckeditor.com/docs/editor/api-reference/plugin
- Puck Overrides API: https://puckeditor.com/docs/editor/api-reference/overrides
- Installed package: `cms/node_modules/@puckeditor/core/package.json`, version 0.24.1
- MDN CSS Grid Lanes / Masonry: https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Grid_lanes
- MDN Intersection Observer: https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API
- MDN `HTMLImageElement.naturalWidth`: https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/naturalWidth
- MDN Fetch API / `FormData` request bodies: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch

**Confidence: MEDIUM overall.** Puck's plugin API and the browser APIs are verified from official/install-package sources. The media API examples are supplied, but live backend behavior, response/status details, and dimension availability remain to be verified.
