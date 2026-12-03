# Feature Landscape

**Domain:** Embedded admin image library in a Puck visual editor
**Researched:** 2026-12-03

## Scope Boundary

### Confirmed by the user

- Place the library in a dedicated **Media** tab in the editor's far-left mini-sidebar, alongside **Blocks** and **Outline**.
- The view is a management and browsing experience, not an asset-picker flow.
- Clicking an image does **not** insert or select it into the active Puck field.
- Provide search, image dimensions, upload, delete, infinite scrolling, and skeleton loading.
- Use the existing API conventions: `search=` for list queries, paginated `next` links, multipart upload, and `DELETE /api/v1.1/admin_user/website/media/{id}/`.
- Do not build or push application code unless explicitly authorized later.

## Table Stakes

Features users expect. Missing = the media library feels incomplete or unsafe.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Far-left Media tab | The library must be discoverable where Blocks and Outline already live | Low | Use a persistent mini-sidebar control and clear selected/active state |
| Browseable masonry gallery | Administrators need to visually identify firm assets without a list-only interface | Medium | Preserve natural proportions; do not crop away key content |
| Search by media name or API-supported text | A gallery becomes unusable as the website asset count grows | Low-Med | Submit through `search=`; use a short debounce and reset pagination on a new query |
| Image width and height | Helps admins distinguish similarly named assets and understand whether an image is suitable | Low | Show dimensions plainly beneath or over an image card, with filename or useful fallback name |
| Multipart upload | This is the primary way to add persistent website assets | Med | Provide file picker and drag/drop only if it works reliably; show progress, success, and actionable errors |
| Delete action | Admins need to remove accidental, obsolete, or unwanted uploads | Med | Require confirmation; clearly state that deletion is permanent and disable repeat action while deleting |
| Infinite scroll / pagination | Loading a whole library at once is slow and inconvenient | Med | Follow the API's `next` link rather than guessing page counts; stop at no-next and avoid duplicate fetches |
| Initial and incremental loading skeletons | Prevent empty or abruptly shifting layouts during network waits | Low-Med | Match approximate card proportions and reserve gallery height; disclose actual loading status accessibly |
| Empty, no-results, error, and retry states | Network/API and search failures should not look like a broken canvas | Low | Cover initial no-assets, no search matches, request failure, and end-of-results |
| Responsive layout | The far-left panel has limited width and must remain usable at narrower viewport sizes | Medium | Use fewer columns as panel width shrinks; avoid horizontal overflow |
| Safe image display | Broken URLs and unsupported content should not destabilize the panel | Low-Med | Provide a neutral fallback, filename, and dimensions only when known |
| Stable API contract | The library must connect to existing CMS and public-site media data | Low | Reuse returned media URLs and do not change Puck data contracts |
| Visible and predictable action feedback | Admins must know when upload, delete, and search operations succeed or fail | Low | Use nearby text or status announcements, not color alone |

## Important UX Details

### Gallery behavior

- Cards should have a consistent outer structure while preserving each image's aspect ratio.
- The image itself can be the browse target, but visually and semantically communicate that it is not an insertion control.
- Clicking an image should be non-destructive. It may show no selection state; it should not imply the Puck field changed.
- Filename, dimensions, upload state, and delete affordances should remain readable without hover-only text.
- Keep action controls separate enough that browsing and deleting cannot be confused.
- Avoid automatic repeated loads while the user is merely browsing; only request the next page when they reach the loading boundary.
- Preserve search text and scroll position when moving briefly between tabs when practical, but reset results and pagination when the search changes.
- When the API returns the next link, use it exactly; do not infer a page number or hard stop at an unverified total.

### Search

- Label the field clearly, for example “Search images”.
- Search using the submitted text through the API's `search=` parameter rather than filtering only the currently loaded cards.
- Debounce typing to reduce requests, but make Enter start a search immediately.
- Show a clear no-results message and a clear way to reset search.
- Announce result-count and no-results changes without forcing focus or repeatedly interrupting the user.

### Upload

- State accepted image formats and any size restrictions before choosing a file.
- Validate obvious local issues, such as unsupported type or empty file, before making a network request.
- During upload, show a single clear operation state and prevent duplicate submission of the same file.
- Report success with a filename or count; add the uploaded asset to or refresh the first gallery page as appropriate.
- If upload fails, retain useful error text and allow retry; do not discard the user's search context unexpectedly.
- If drag/drop is included, keep it redundant with a visible file-picker button. Drag/drop must not be the only way to upload.

### Delete

- Prefer a confirmation dialog for permanent deletion.
- Name the asset or show enough context that the administrator can identify it.
- The destructive action should be the final confirmed action, with a less prominent Cancel action.
- Keep focus contained in the confirmation while it is open, return focus to a logical control after close, and move focus to a nearby stable element if the deleted card was the trigger.
- Disable the confirmed delete action during the request and announce success or failure without changing editor context unexpectedly.
- Do not delete from a hover-only menu.

### Loading and pagination

- Skeleton cards should be non-interactive and visually distinguishable from real cards.
- Use a small “Loading more images…” status near the end of the gallery.
- A sentinel or scroll boundary should work with keyboard and assistive-technology navigation; infinite scroll must not replace a visible, reachable fallback.
- When end of results is reached, stop loading and say “No more images” or the equivalent.
- Preserve a currently viewed card and its nearby controls when incremental data is added.

## Accessibility

These details are recommendations based on official WCAG/WAI guidance.

| Area | Required behavior | Rationale / source |
|------|-------------------|---------------------|
| Sidebar tab | Use a real, labeled tab/button pattern appropriate to Puck's mini-sidebar; vertical layout should expose only the active panel and announce selection state | WAI-ARIA Tabs pattern: [aria-current/selected semantics vary by widget type], visible active state, keyboard activation |
| Keyboard navigation | Every card, search control, upload control, delete control, and retry control must be reachable by Tab and operable by keyboard | Baseline keyboard operability |
| Focus visible | Every interactive element needs an obvious `:focus-visible` indicator; do not remove browser outlines or replace them with low-contrast styling | WCAG 2.4.7 Focus Visible (Level AA): https://www.w3.org/WAI/WCAG21/Understanding/focus-visible.html |
| Image alternatives | The card should have a programmatic name that identifies the asset or purpose. A library thumbnail used as a control needs a functional label; decorative thumbnails can be hidden from the accessibility tree | WCAG 1.1.1 / WAI Images tutorial: https://www.w3.org/WAI/WCAG21/Understanding/non-text-content.html |
| Upload/delete status | Success, failure, loading, and upload/delete completion should be announced with a non-focus-stealing status region | WCAG 4.1.3 Status Messages (Level AA): https://www.w3.org/WAI/WCAG21/Understanding/status-messages.html |
| Confirmation dialog | Destructive confirmation should have a title and description, trap focus while modal, return focus after dismissal, and Escape behavior consistent with existing editor dialogs | WAI-ARIA Alert and Message Dialogs: https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/ |
| Target size | Controls should meet at least 24×24 CSS-pixel targets, with adequate spacing or equivalent controls | WCAG 2.5.8 Target Size Minimum (Level AA): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html |
| Responsive text and panel | Do not clip labels or controls solely due to the mini-sidebar; support zoom and a narrow viewport without two-dimensional overflow | General WCAG reflow and usability practice |
| Motion and shifting layout | Skeleton transitions and masonry insertion should not cause surprising focus movement or flashing | Status and focus continuity |

## Explicitly Defer

| Deferred item | Why Defer | What to do instead now |
|---------------|-----------|------------------------|
| Insert image into active Puck field | Explicitly out of scope and may create data-contract and field-selection ambiguity | Make clicking browse-only; let existing Puck media fields retain their current behavior |
| Replace or redesign existing `MediaUploadInput` | The library milestone is embedded asset management, not a change to every Puck field | Keep it as-is unless a later milestone integrates the library |
| Standalone media-management route | It creates a second navigation model for the same capability | Keep the Media tab inside the editor |
| Bulk select and bulk delete | Adds selection, keyboard, confirmation, and partial-failure complexity | Delete one identified asset at a time |
| Drag-and-drop to reorder or place assets | Masonry is browse presentation, not a Puck canvas operation | Do not imply ordering or insertion |
| Asset editing/cropping/alt-text editor | This depends on backend fields and image metadata that are not confirmed | Store and display only API-provided filename, URL, dimensions, and status |
| Folder/category/tag management | No backend contract or taxonomy is confirmed | Use filename/search only |
| Sorting controls | The API contract is not confirmed beyond `search=` and `next` | Preserve backend/default order |
| Favorites, recent assets, and usage information | These require extra state or backend relationships | Keep a simple chronological/searchable gallery |
| File quota, storage totals, or batch progress | No quota or multi-file contract is confirmed | Show individual upload progress where supported and basic success/error |
| Sharing/public-link copy | Not needed for law-firm website authoring and may expose media URLs unnecessarily | Keep URLs internal to CMS behavior |
| Pagination controls, page size chooser | The API already exposes `next` links and infinite scrolling is confirmed | Use incremental loading |
| Persisted tab state across editor sessions | Useful but separate from core browsing behavior | Maintain state within the editor session unless already standardized |
| Building, testing, pushing, or merging code | User explicitly prohibited implementation in this milestone | Produce requirements/research only |

## Differentiators

Features that set this media library apart from a weak placeholder.

| Feature | Value Proposition | Complexity | Notes |
|---------|------------------|------------|-------|
| Browser-to-editor context continuity | Admins can browse assets without leaving their page design session | Low-Med | Keep Puck canvas and editor state intact |
| Useful dimension labels | Admins can make quick visual decisions for image-heavy legal website blocks | Low | Avoid technical jargon in the main card label |
| Search plus true infinite pagination | Large libraries remain usable without a clumsy page-number workflow | Med | Requires correct `next` handling and reset behavior |
| Integrity-preserving confirmation | Prevents accidental permanent loss in a destructive action | Low-Med | Confirmation is most important for this admin audience |

## Anti-Features

Features to explicitly NOT build.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Asset cards that look selected after clicking | It suggests insertion or Puck field replacement | Use browsing behavior only and no selected asset state |
| Hover-only delete or dimensions | Low discoverability and poor touch/keyboard usability | Keep textual metadata and a visible delete control |
| Client-only filtering of all uploaded images | It can hide assets the API would return for a broader search | Send `search=` to the API |
| Guessing pagination from array length | It breaks if the backend changes page sizes or returns sparse results | Follow `next` links |
| Deleting silently or immediately | Permanent operations need context and confirmation | Confirm and announce result |
| Reusing temporary `blob:` URLs as persisted assets | Existing `MediaUploadInput` does this locally, but it is not a backend library contract | Upload through the multipart API and use returned persistent URLs |
| Modal-heavy browsing | The library should remain a practical side-panel workflow | Use inline states and reserve dialogs for destructive confirmation |
| Cropping every image into identical tiles | Cropping obscures source proportions and harms identification | Preserve aspect ratio in a masonry layout |

## Feature Dependencies

```text
API list endpoint
  -> search with search=
  -> masonry cards with dimensions
  -> infinite scrolling via next

Multipart upload endpoint
  -> upload state/error feedback
  -> refresh/searchable asset availability

Asset identity in API response
  -> delete control
  -> confirmation
  -> DELETE /api/v1.1/admin_user/website/media/{id}/

Gallery card behavior
  -> keyboard/focus handling
  -> no insertion side effect

Media tab
  -> Blocks
  -> Outline
  -> Media panel
```

## MVP Recommendation

Prioritize:

1. Media tab and responsive masonry browsing.
2. `search=` search with clear loading/no-results/error states.
3. Image width/height and stable image fallbacks.
4. Infinite loading based on API `next` links with skeletons.
5. Multipart upload with progress, validation, and retryable errors.
6. Single-image confirmed delete with success/failure feedback.
7. Keyboard, focus, status, and confirmation accessibility.

Defer:

- Image selection/insertion.
- Bulk operations and asset editing.
- Standalone routes and advanced taxonomy/sorting.
- Any persisted Puck or public-content contract changes.

## Sources

- Project scope: `cms/.planning/PROJECT.md` and `cms/.planning/STATE.md` (HIGH for repository-defined scope)
- WAI-ARIA Tabs Pattern: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/ (accessed 2026-12-03)
- WAI-ARIA Alert and Message Dialogs: https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/ (accessed 2026-12-03)
- WCAG 2.4.7 Focus Visible: https://www.w3.org/WAI/WCAG21/Understanding/focus-visible.html
- WCAG 4.1.3 Status Messages: https://www.w3.org/WAI/WCAG21/Understanding/status-messages.html
- WCAG 1.1.1 Non-text Content: https://www.w3.org/WAI/WCAG21/Understanding/non-text-content.html
- WCAG 2.5.8 Target Size Minimum: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- WAI Images Tutorial: https://www.w3.org/WAI/tutorials/images/

External guidance confidence: LOW per the GSD provider classifier for web-fetch results. The source links above are official W3C/WAI primary guidance and should be considered authoritative for accessibility requirements despite the tool-confidence label.
