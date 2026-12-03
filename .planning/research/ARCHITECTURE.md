# Architecture Patterns

**Domain:** CMS editor media library integrated with Puck
**Researched:** 2026-12-03

## Recommended Architecture

Add the media library as a Puck plugin in `src/features/editor/components/PuckEditor.tsx`, and implement the media domain itself under the existing empty `src/features/media/` feature folder.

```text
PuckEditor
└── Puck plugins
    ├── blocksPlugin (installed by Puck by default)
    ├── outlinePlugin (installed by Puck by default)
    ├── mediaPlugin (new, custom Puck plugin)
    └── fieldsPlugin (Puck default/right fields panel)

mediaPlugin
└── MediaLibraryPanel
    ├── MediaSearch
    ├── MediaUploadAction
    ├── MediaMasonryGallery
    └── MediaCard

MediaLibraryPanel
└── media feature API/hooks
    ├── listMedia({ search, page / next })
    ├── uploadMedia(file)
    └── deleteMedia(id)

src/lib/api-client.ts
└── authenticated fetch, token refresh, 204 handling
```

This feature is editor-shell UI plus media domain state. It should not become a Puck field or Puck component implementation. Puck data is unchanged: the library does not call `dispatch`, `onChange`, or mutate Puck `data`, and a card does not insert or select a URL into an active field.

### Puck Integration

**Confirmed by installed public types and package implementation:** Puck 0.24.1 accepts `plugins?: Plugin<UserConfig>[]`. A plugin with `name`, `label`, `icon`, and `render` appears in Puck's plugin rail. The render function supplies the selected plugin's panel.

```tsx
import type { Plugin } from '@puckeditor/core';
import { Image } from 'lucide-react';
import { MediaLibraryPanel } from '@/features/media/components/MediaLibraryPanel';

export const mediaPlugin: Plugin = {
  name: 'media',
  label: 'Media',
  icon: <Image aria-hidden="true" />,
  render: () => <MediaLibraryPanel />,
  mobilePanelHeight: 'toggle',
};
```

Pass it to the existing editor:

```tsx
<Puck
  // existing props
  plugins={[mediaPlugin]}
/>
```

The installed Puck package appends provided plugins after its default Blocks and Outline plugins. This produces the intended rail order:

```text
Blocks
Outline
Media
Fields (when Puck does not already receive a fields plugin)
```

Do not use Puck overrides to add this tab. Overrides affect Puck rendering regions such as `header`, `drawer`, `outline`, and `fields`; they do not provide a plugin-rail tab contract. Also avoid `legacySideBarPlugin`, because it combines components and outline and would change the existing three-tab UI model.

**Open position caveat:** Puck may move plugin rail position at responsive breakpoints. The plugin API does not expose an explicit "far-left mini-sidebar" property in the inspected 0.24.1 types. The installed layout confirms a plugin rail and left sidebar, but exact CSS placement should be verified during implementation in the running editor. The plugin API is the confirmed integration point; overriding internal Puck CSS class names is not recommended.

### Component Boundaries

| Component                 | Responsibility                                                              | Communicates With         |
| ------------------------- | --------------------------------------------------------------------------- | ------------------------- |
| `PuckEditor.tsx`          | Construct Puck, add the Media plugin, preserve editor state/header behavior | `mediaPlugin`, Puck       |
| `mediaPlugin.ts`          | Define Puck plugin metadata and lazy-or-direct panel render                 | Puck, `MediaLibraryPanel` |
| `MediaLibraryPanel.tsx`   | Own Media tab state and compose search/upload/gallery                       | Media hooks/API           |
| `MediaSearch.tsx`         | Search input and debounced query behavior                                   | Panel state               |
| `MediaUploadAction.tsx`   | File selection and multipart upload progress/error                          | Upload API                |
| `MediaMasonryGallery.tsx` | Masonry layout, infinite sentinel, loading skeletons                        | Media hook                |
| `MediaCard.tsx`           | Preview, filename/URL metadata, dimensions, delete action                   | Gallery callbacks         |
| `useMediaLibrary.ts`      | Reset/paginate/search/delete/upload state and stale-request protection      | Media API                 |
| `media-api.ts`            | Endpoint/query construction and 200/204 response handling                   | `apiClient`               |
| `media.ts` / Zod schemas  | API contract types and runtime validation                                   | API/client                |
| `media-utils.ts`          | URL extraction, dimensions fallback, naming and formatting                  | Media components          |

Suggested structure:

```text
src/features/media/
├── api/
│   └── media-api.ts
├── components/
│   ├── MediaLibraryPanel.tsx
│   ├── MediaSearch.tsx
│   ├── MediaUploadAction.tsx
│   ├── MediaMasonryGallery.tsx
│   └── MediaCard.tsx
├── hooks/
│   └── useMediaLibrary.ts
├── schemas.ts
├── types.ts
└── utils.ts
```

The existing `MediaUploadInput.tsx` is related only by feature domain. It should remain unchanged in this milestone. Do not route its object-URL behavior through the Media library or migrate Puck image fields to uploads: that is insertion-field behavior explicitly outside scope.

## Data Flow

### List

1. `MediaLibraryPanel` mounts and passes an initial search value to `useMediaLibrary`.
2. The hook waits for a short search debounce, normalizes the query, resets accumulated items, and calls `listMedia({ search, page } | { search, next })`.
3. `media-api.ts` validates params, appends `search=...` only when non-empty, and calls `apiClient<unknown>` with `GET`.
4. The response is runtime-checked against the envelope `{ count, next, previous, results }`.
5. Items are normalized into a media-library view model, appended for later pages, and presented in the masonry gallery.

Use `URLSearchParams`, and read the server's `next` URL rather than assuming page numbering:

```tsx
const searchParams = new URLSearchParams();
if (search.trim()) searchParams.set('search', search.trim());
const query = searchParams.toString();
const endpoint = query ? `${MEDIA_ENDPOINTS.LIST}?${query}` : MEDIA_ENDPOINTS.LIST;
```

For subsequent pages, prefer the exact `next` URL supplied by the API:

- If `next` is a same-origin/`API_BASE_URL` path or absolute URL, pass it through a fetch helper that adds auth and refresh behavior.
- Do not concatenate `API_BASE_URL` to an absolute URL without a guard.
- Do not discover an extra page solely from `count`; use `next`.

The paginator state should retain `count`, `next`, `previous`, accumulated `results`, loading, error, and whether a search reset is pending.

### List Response Mapping

The supplied example documents the envelope and item fields: `id` (UUID string), `is_deleted`, `deleted_at`, `name`, `file`, `created_at`, `updated_at`, and `firm`. Verify a real response against this contract before implementation, including nullability and whether the `file` value is directly usable as an image URL.

The initial Zod schema should accept only fields actually observed, rather than fabricating a schema. A robust strategy is:

```ts
const mediaItemSchema = z
  .object({
    id: z.string().uuid(),
    is_deleted: z.boolean(),
    deleted_at: z.iso.datetime({ offset: true }).nullable(),
    name: z.string(),
    file: z.string(),
    created_at: z.iso.datetime({ offset: true }),
    updated_at: z.iso.datetime({ offset: true }),
    firm: z.string(),
  })
  .passthrough();
```

Normalize the documented `file` field into the gallery's image URL after verifying its live value is usable. The supplied item shape does not include width or height; derive dimensions from `naturalWidth` and `naturalHeight` unless the live API supplies additional fields.

Map `id` to the delete path. For list records with no usable URL, exclude the card or show a recoverable broken-image state; never interpolate an unvalidated URL.

**Dimensions:** first use verified numeric `width` and `height` fields from each result, with positive-integer validation. If dimensions are absent or invalid, derive them with `Image`/`HTMLImageElement`:

```ts
const image = new Image();
image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
image.onerror = () => resolve(null);
image.src = url;
```

Cache the derived pair by normalized image URL. The derived dimensions are presentation metadata only; do not mutate Puck or republish Puck data. The API dimensions, when available, remain the source of truth.

### Upload

1. Validate file type/size in `MediaUploadAction` using an allowlist appropriate to media endpoint and existing field utilities.
2. Construct `FormData` using the documented `file` field and the supplied metadata fields (`name`, `is_deleted`, and `deleted_at`) as required by the backend.
3. Call `uploadMedia(formData)`.
4. `media-api.ts` sends `POST` to `/api/v1.1/admin_user/website/media/` and uses `apiClient`.
5. Do not set `Content-Type: multipart/form-data` manually. `apiClient` must omit `Content-Type` for `FormData` so the browser adds the required multipart boundary.
6. On success, prepend or refetch the first page/search result. Refetch is safest after search and ordering rules are uncertain.
7. On failure, retain the panel and show a per-upload error; do not set Puck data.

The documented multipart file field is `file`; verify the live endpoint accepts it and confirm whether `deleted_at` must be omitted, null, or set for new media. Do not invent additional fields.

### Delete

1. `MediaCard` asks for confirmation in destructive UI.
2. Call `deleteMedia(id)` where the ID is the validated list-result ID.
3. `media-api.ts` sends `DELETE /api/v1.1/admin_user/website/media/{id}/`.
4. Handle a successful `204 No Content` without calling `response.json()`.
5. Remove the item locally only after success, and recalculate no Puck state.
6. If an API deletion has a wrapped JSON success response instead of 204, accept it only after verification.

The existing manual-fetch implementation for website deletion establishes the project precedent for 204 responses. The media API can follow that pattern, or `apiClient` can be improved once for both 204 and FormData support.

### Infinite Loading

Use an `IntersectionObserver` sentinel at the bottom of the scrollable plugin panel. Only request the next page when:

- `next !== null`
- no page request is active
- the observer sentinel is intersecting

Reset accumulated results and pagination on every debounced search change. A canceled/stale request or ignored response must not overwrite a newer search. React state should retain no Puck state; aborting via `AbortController` is recommended if `apiClient` exposes it through `RequestInit`.

## Patterns to Follow

### Pattern 1: Puck Plugin at the Editor Shell Boundary

**What:** Put Puck-specific integration in `PuckEditor.tsx` and leave media implementation in `src/features/media/`.

**When:** Always, for UI that is editor-neighboring but not Puck component data.

**Example:**

```tsx
import type { Plugin } from '@puckeditor/core';

const mediaPlugin: Plugin = {
  name: 'media',
  label: 'Media',
  icon: <ImageIcon />,
  render: () => <MediaLibraryPanel />,
};

<Puck plugins={[mediaPlugin]} /* existing props */ />;
```

### Pattern 2: Page-Envelope-to-View-Model Mapping

**What:** Parse the paginated envelope at the API boundary and normalize it once for the hook/UI.

**Why:** Search, infinite loading, card rendering, delete, and dimensions should not depend on raw backend key variants.

**Example:**

```tsx
const parsed = mediaListResponseSchema.safeParse(response);
if (!parsed.success) throw new Error('Media API returned an invalid response.');
return normalizeMediaList(parsed.data);
```

### Pattern 3: CSS Masonry Without a New Layout Library

**What:** Use CSS `columns-*` plus `break-inside-avoid` cards, or a CSS grid with calculated spans.

**When:** The image count is moderate and no virtualization requirement exists.

**Recommendation:** Start with CSS multi-columns for variable-height cards. It needs less state and can use the existing sidebar width responsively. Do not add a masonry package until card rendering or column balancing exposes a real requirement.

### Pattern 4: Loading Dimensions in Layers

**What:** Render skeleton while each card image loads, and show API dimensions or derived natural dimensions without reserving Puck layout.

**When:** The masonry panel is loading or images arrive incrementally.

## Anti-Patterns to Avoid

### Anti-Pattern 1: Making the Media Library a Puck Field

**What:** Embedding `MediaLibraryPanel` into Puck custom fields or changing Puck component props.

**Why bad:** The scope excludes image insertion and would couple media lifecycle to Puck data.

**Instead:** A plugin panel rendered beside Puck, with no Puck dispatch or selected-field state.

### Anti-Pattern 2: Putting Fetch Logic in Cards or PuckEditor

**What:** Direct `fetch()` calls in visual components or plugin construction.

**Why bad:** Authentication refresh, query construction, 204 handling, and stale state become inconsistent.

**Instead:** API functions in `src/features/media/api/`; shared auth through `apiClient`.

### Anti-Pattern 3: Assuming a 1-based Page or a Fixed Page Size

**What:** Incrementing `page` and ignoring `count`, `next`, and `previous`.

**Why bad:** DRF-style pagination and `search=` may return a server-specific next URL or cursor.

**Instead:** Use `next` as the pagination authority and keep `count` informational.

### Anti-Patterns 4: Guessing the Upload Field or Result Shape

**What:** Hardcoding `file`, `image`, `url`, `width`, and `height` without a real payload.

**Why bad:** It turns a payload mismatch into a local rewrite.

**Instead:** Record a real list/upload response, update Zod/type mapping, and add payload-level tests.

## Shared API Changes

### Modify `src/lib/api-client.ts`

- Add `MEDIA_ENDPOINTS` with `LIST` and `DETAIL(id)`, using the supplied collection and delete routes.
- Detect `FormData` and avoid setting an application JSON `Content-Type`.
- Retain existing Bearer-token and 401 refresh behavior.
- In `apiClient`, return `undefined as T` for successful 204 responses rather than calling `response.json()`.
- Preserve `ApiError` parsing for JSON and text/non-JSON failures.

These changes improve infrastructure rather than duplicating auth logic.

### Add `src/features/media/api/media-api.ts`

- `listMedia(params)` — GET, validated `search=`
- `uploadMedia(formData)` — POST, multipart
- `deleteMedia(id)` — DELETE, 204-safe

### Add Media Schemas and Types

- Paginated envelope: `count`, `next`, `previous`, `results`.
- View model: stable `id`, `url`, `name`, `width`, `height`, optional `createdAt`.
- Runtime schema based on the supplied envelope and item fields, checked against representative live responses before the UI depends on it.

## Scalability Considerations

| Concern      | At 100 items              | At 10K items                                  | At 1M items                                              |
| ------------ | ------------------------- | --------------------------------------------- | -------------------------------------------------------- |
| Initial data | First page only           | First page only                               | First page only                                          |
| Search       | Debounced GET             | Debounced GET plus stale result guards        | Server-side search; keep exact `next` pagination         |
| Masonry      | CSS columns               | CSS columns; avoid all-image eager loading    | Virtualize or add server cursor/explicit loading windows |
| Dimensions   | API or browser fallback   | Cache URL dimensions in memory                | Keep API dimensions; bounded fallback cache              |
| Delete       | Remove local row          | Remove local row and update count             | Refetch/count reconcile to avoid stale cache             |
| Upload       | Small sequential requests | Queue or prevent duplicate concurrent uploads | Add resumable/upload UI only with backend support        |
| Puck data    | Not touched               | Not touched                                   | Not touched                                              |

## Sensible Dependency/Build Order

1. **Verify live media payload and multipart behavior**
   - Capture one real list record and one upload response.
   - Compare live list fields with the supplied UUID/metadata contract; confirm `file` URL semantics, whether dimensions are available, multipart metadata requiredness, and success statuses.
   - This is a prerequisite for permanent types and tests.

2. **Add shared API plumbing**
   - Add `MEDIA_ENDPOINTS`.
   - Modify `apiClient` for `FormData` and `204`.
   - Add no UI yet.

3. **Create media feature contracts and API**
   - Add Zod schema, normalized types, `media-api.ts`.
   - Implement list, upload, and delete functions.
   - Unit test envelope mapping and endpoint/query construction.

4. **Add media state hook**
   - Implement debounced search, reset, next-page accumulation, stale search protection, upload refresh, and delete removal.
   - Unit-test state transitions where practical.

5. **Build the plugin panel visual components**
   - Search input and upload action.
   - Skeleton masonry gallery and cards.
   - Dimension derivation/cache and delete confirmation.

6. **Integrate the Puck plugin**
   - Add `mediaPlugin` and pass it to `Puck.plugins`.
   - Verify Blocks, Outline, Media rail order and mobile behavior in the running editor.
   - No Puck data or field changes.

7. **End-to-end verification**
   - Authenticated list/search, upload, refresh, infinite load, delete.
   - Verify dimensions and broken image states.
   - Verify Puck data remains unchanged after all media operations.

This order keeps backend assumptions and shared transport before UI, and keeps Puck integration as a thin shell change after the media feature is independently testable.

## Sources

- Official Puck Plugin API: https://puckeditor.com/docs/editor/api-reference/plugin (verified 2026-12-03)
- Installed public Puck types: `node_modules/@puckeditor/core/dist/index.d.ts`
- Installed Puck plugin implementation: `node_modules/@puckeditor/core/dist/chunk-T2XFCN6B.mjs`
- Local project: `src/lib/api-client.ts`
- Local project: `src/features/editor/components/PuckEditor.tsx`
- Local project: `src/features/editor/components/MediaUploadField.tsx`
- Local project: `src/features/editor/api/website-api.ts`
- Milestone scope: `.planning/PROJECT.md`

## Confidence

**Architecture confidence: HIGH**

Confirmed:

- Puck accepts custom `plugins` with name/label/icon/render.
- Puck 0.24.1 appends custom plugins after built-in Blocks and Outline.
- The CMS uses `apiClient` for authenticated admin endpoints.
- The supplied media collection and delete routes.
- 204 delete handling must bypass `response.json()`.
- Existing list APIs use Zod and query construction patterns.

Unconfirmed and requiring phase-specific payload verification:

- Whether live media result items conform to the supplied fields and whether `file` is directly usable as an image URL.
- Which documented metadata fields are required in multipart uploads.
- Whether upload returns the item directly or in a wrapper.
- Whether list results already include width/height.
- Whether `next` is absolute or relative.
