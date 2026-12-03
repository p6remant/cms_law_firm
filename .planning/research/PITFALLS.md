# Domain Pitfalls

**Domain:** Authenticated media CRUD and infinite-scrolling gallery inside the React/Puck CMS editor
**Researched:** 2026-12-03

## Critical Pitfalls

### Pitfall 1: Search or pagination responses arrive out of order

**What goes wrong:** A slow request for an older search or earlier page can replace a newer search result, append results from the wrong query, or keep stale skeleton/loading state. In a masonry panel, this can also create duplicate cards or jump the scroll position.

**Prevention:**

- Debounce typed search (300 ms is consistent with the existing inquiries hook) and execute Enter immediately.
- Treat every request as a query-scoped state machine. On search change, clear `items`, reset `next`, increment a request generation, and do not merge the old result set.
- Use one request-in-flight guard for incremental pages.
- Abort obsolete list requests with `AbortController` when the media API supports passing `signal` through `apiClient`; otherwise use a monotonic request ID plus cancellation flags and ignore stale resolutions.
- Never append a response unless its search key and `next` key match the current request state.
- Follow the API's `next` URL exactly. Do not derive the next request from array length or an assumed page-size/`count`.

**Detection:**

- Tests issue search A, then search B, resolve B, then resolve A, and assert that only B remains.
- Tests load page 1, start page 2, change search, and assert no page 2 rows enter the reset state.
- Instrument request IDs and log stale-response rejections only in development/test.
- Repeat rapid typing, immediate Enter, and tab/panel remount cases in the browser.

**Repository precedent:** `cms/src/features/inquiries/hooks/useInquiriesTable.ts` already uses request IDs and cancellation checks for server-side search. Reuse that pattern rather than inventing a separate race model.

**Confidence:** HIGH for stale-response prevention; MEDIUM for whether this backend supports request cancellation, because `apiClient` would need to preserve `signal`.

---

### Pitfall 2: Live responses diverge from the supplied media contract

**What goes wrong:** Assuming the live backend exactly matches its supplied example can still break cards or deletion if nullability, URL semantics, or response wrappers differ. The user-provided example documents `{ count, next, previous, results }` and result fields `id` (UUID string), `is_deleted`, `deleted_at`, `name`, `file`, `created_at`, `updated_at`, and `firm`; it does not include image dimensions.

**Prevention:**

- Capture one real list response and compare it with the supplied envelope and item fields; verify `deleted_at` nullability and whether `file` is a directly usable image URL.
- Validate the documented UUID string ID and normalize records into a local `MediaItemViewModel`; do not leak raw backend naming through components.
- Validate `file` as a safe usable image URL or documented relative path. Reject unsupported schemes and malformed values.
- Derive image dimensions from the loaded image unless the live API provides additional dimension fields.
- Follow `next` exactly and preserve the `search=` query rather than assuming page numbers.

**Detection:**

- Fixture tests use both direct and wrapped success forms only if a real contract includes them.
- Negative tests cover invalid/missing UUID, unusable `file`, invalid dates, and missing or non-positive dimensions if the API later supplies them.
- Network code logs a non-secret validation error and renders a recoverable card fallback.
- Compare one upload response with one list response: the newly uploaded ID/URL must appear and pass the same normalizer.

**Confidence:** HIGH that live behavior should be checked against the supplied contract; MEDIUM for exact backend nullability and URL semantics because only an example payload was supplied.

---

### Pitfall 3: Image dimensions and layout shift

**What goes wrong:** A masonry layout with unknown intrinsic dimensions can collapse, jump, or reflow every time an image loads. API dimensions may be missing, stale, wrong, or in a field name incompatible with the actual payload.

**Prevention:**

- Use a reserved aspect-ratio/container size for every card, sourced from validated API `width` and `height` when available.
- If dimensions are missing/invalid, derive `naturalWidth/naturalHeight` after load and cache by normalized URL.
- Derive dimensions once per URL, cancel or guard stale callbacks on card unmount, and do not let derived metadata mutate Puck data or trigger editor save.
- Keep fallback/card ratios bounded, and show filename plus “Dimensions unavailable” rather than fake measurements.
- Lazy-load below-the-fold images and include `loading="lazy"`, `decoding="async"`; do not lazy-load a broken image with no fixed box.

**Detection:**

- Component tests verify invalid `0`, negative, string, missing, and stale metadata do not create division-by-zero or layout values.
- Browser test with throttled network records no card overlap or abrupt masonry recalc beyond the loaded intrinsic ratio.
- Test load/error events, remount, and cache reuse.
- Run at narrow, medium, and wide panel widths and verify no horizontal overflow.

**Confidence:** HIGH for reserve-aspect-ratio prevention; MEDIUM for whether dimensions are included in the API payload.

**Sources:**

- MDN, “Canvas? no—HTMLImageElement naturalWidth/naturalHeight” and browser image loading behavior: https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/naturalWidth
- Project existing media utility behavior: `cms/src/features/editor/utils/media-utils.ts`

---

### Pitfall 4: `blob:` URL behavior leaks into the new library

**What goes wrong:** The existing Puck `MediaUploadInput` produces temporary `blob:` URLs. If copied into the library implementation or persisted, the URL will stop working after navigation/reload and may enter Puck or public content as an invalid asset reference.

**Prevention:**

- Keep the existing temporary uploader isolated. It is not an upload implementation and must not call the new media API.
- In the library, display only persisted URLs returned by the list/upload API.
- Add a guard that rejects or clearly labels `blob:` URLs in library state and never submits them to a delete or public-Puck contract.
- Do not change Puck data, call Puck `dispatch`, or adapt the existing field in this milestone.

**Detection:**

- Test uploads in the library and assert network `POST` followed by a persistent URL in list state.
- Search code for `.startsWith('blob:')` only in the existing field or expected existing utility; reject if a library card or media API normalizer accepts it.
- Reload after upload and verify the card remains by URL; a `blob:` card is a fail.

**Confidence:** HIGH for repository behavior: `MediaUploadField.tsx` explicitly calls `URL.createObjectURL(file)`.

---

### Pitfall 5: Infinite sentinel fires duplicates or fetches outside the active search

**What goes wrong:** A short/high sentinel can trigger repeated page requests, especially when the gallery's loading status is tall. Observer callbacks can also continue after search reset or Puck tab unmount.

**Prevention:**

- Observe one stable sentinel inside the media panel's actual scroll container, not the browser viewport unless that is the actual panel root.
- Set `root` to the scroll container and a modest `rootMargin` such as 200 px.
- Gate on `isIntersecting`, `next !== null`, `isLoadingMore === false`, and an active-search/request-key match.
- Synchronously mark the page request in flight before starting; do not await state updates to prevent duplicate calls.
- Disconnect observers on unmount or search reset, and use `AbortController`/request keys for any in-flight request.
- Render a visible “Load more” fallback button in addition to the observer, especially for keyboard users and environments where observers do not trigger.

**Detection:**

- Unit/integration test scrolls to sentinel and confirms exactly one request until its promise resolves.
- Test stale sentinel callbacks after search reset and assert no old `next` URL is requested.
- Test at the final page and confirm no more fetches and no endless loading.
- Browser test can reveal whether Puck's nested sidebar scroll container is the intended `root`.

**Sources:**

- MDN Intersection Observer API: https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API
- Existing panel layout and Puck plugin contract: `cms/node_modules/@puckeditor/core/dist/actions-0EHeGita.d.ts`

**Confidence:** HIGH for observer safeguards; MEDIUM for exact Puck scroll-container behavior until visually implemented.

---

### Pitfall 6: Multipart upload loses the boundary or encodes auth incorrectly

**What goes wrong:** Sending `JSON.stringify(file)`, setting a manual `Content-Type: multipart/form-data`, or appending with the wrong field name makes the server receive no file or malformed body. Retrying an upload after refresh can duplicate assets if repeated safely/unsafely, and 401 refresh behavior can turn a file body into an invalid second request.

**Prevention:**

- Build `new FormData()` with the documented `file` field and `name` derived from the selected file; include `is_deleted` and `deleted_at` according to backend-requiredness.
- Do not set `Content-Type` manually for `FormData`; let Fetch add the multipart boundary. Preserve `Accept` and add `Authorization: Bearer <token>`.
- Reuse `apiClient` only after it correctly recognizes `body instanceof FormData` and omits `Content-Type`. Do not add a JSON fallback header.
- On 401, refresh once and retry the same logical upload once. Use an operation ID or disable Submit during retry to avoid duplicate user clicks.
- Verify the live POST accepts the documented fields and establish which are required; do not invent additional metadata fields.
- Validate type/empty/size locally and enforce server validation too.

**Detection:**

- Capture `RequestInit` in tests and assert:
  - `body` is `FormData`;
  - no explicit `Content-Type`;
  - field name and filename match the contract;
  - Bearer header is present.
- Test 401 then 200: exactly two network attempts and one asset appears.
- Test 401 twice/refresh failure: stop, clear stale auth, show sign-in/session guidance, and do not retry indefinitely.
- Test a network timeout and compare whether the backend exposes an IDempotency contract; otherwise, retry only with explicit confirmation.

**Sources:**

- MDN Using FormData Objects: https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects
- Existing auth behavior: `cms/src/lib/api-client.ts` refreshes Bearer tokens on 401.

**Confidence:** HIGH for multipart boundary/header behavior; MEDIUM for backend-requiredness and upload response details because only an example request was supplied.

---

### Pitfall 7: 204 delete is parsed as JSON or repeated destructively

**What goes wrong:** The shared `apiClient` currently calls `response.json()` unconditionally, so media `DELETE` likely throws on the supplied 204-style success. Rapid repeated delete clicks can send duplicate delete requests, and successful deletion can be lost in a stale search response.

**Prevention:**

- Add centralized no-content handling: for `204` or empty body, return a successful sentinel/`null` rather than calling `response.json()`.
- Keep `DELETE /api/v1.1/admin_user/website/media/{id}/` exact and validate the ID before URL interpolation.
- Disable the delete action and track deleting IDs so repeat calls are ignored.
- Remove a card only after confirmed success. Optimistically remove only if rollback is implemented.
- Preserve the current search and next state. If deletion lands on a paginated boundary, refetch the current page or reload from the first search page; do not leave an invisible hole or duplicate an item.
- Confirm with an alert dialog and make Cancel/Escape safe.

**Detection:**

- Tests cover 204, empty 200, JSON 200/202 if supplied, 401 refresh, 403/404, 409/422, timeout/network failure.
- Assert no `response.json()` call or exception on 204.
- Double-click test sends only one DELETE.
- Delete a card, then resolve an older list response; assert stale response cannot reinsert the deleted ID.
- Add/keep a tombstone set until a successful refetch proves the item absent.

**Repository precedent:** `cms/src/features/editor/api/website-api.ts` uses manual fetch for website deletion because `apiClient` cannot parse 204. This can be the same bug pattern unless the shared client is repaired first.

**Confidence:** HIGH for the existing `apiClient` 204 issue based on `cms/src/lib/api-client.ts:217`; HIGH for the delete endpoint from PROJECT.md.

---

### Pitfall 8: Upload/delete errors destroy editor context or show no retry

**What goes wrong:** Generic toast-only errors, a full-panel replace, or closing Puck/plugin state after failure can make the operation appear to have worked or hide the remaining file context.

**Prevention:**

- Keep upload/delete state local to the media feature and preserve Puck `data` and autosave state.
- Map 400/413/415/422 to actionable validation text; map 401 to refresh/session guidance; map 403 to permissions; map 404/409/5xx/network to retryable text.
- Keep a retry affordance for failed upload and delete; prevent duplicate upload while one is running.
- Announce success/failure through existing toast plus `role="status"`/`aria-live="polite"` status text for key panel state.
- Do not mutate Puck data or call save/publish automatically after media CRUD.

**Detection:**

- For each status family, assert message, retry availability, and editor Puck snapshot unchanged.
- Submit an upload twice; ensure a second click is disabled.
- Trigger delete failure, then verify card and focus remain in place.
- Capture Puck `onChange` calls during media operations and assert zero calls.

**Confidence:** HIGH for Puck isolation and context preservation; MEDIUM for exact backend error statuses.

---

## Moderate Pitfalls

### Pitfall 9: Masonry implementation confuses management with insertion

**What goes wrong:** A card `onClick` that looks selectable or a hover copy/insert affordance can imply that the asset is inserted into Puck fields, violating the confirmed management-only scope.

**Prevention:**

- Do not call Puck `dispatch`, `onChange`, or field setters from media cards.
- Make the card visually browse-only; use separate delete controls and non-selection semantics.
- Do not add “insert,” “select,” drag, or selected/checkmark affordances.
- Verify Puck page data remains deeply unchanged after opening, searching, uploading, or deleting.

**Detection:**

- Snapshot Puck data before and after every media operation.
- Search component code for Puck dispatch/usePuck calls under `src/features/media/`; there should be no dependencies on Puck state.

**Confidence:** HIGH from milestone scope.

---

### Pitfall 10: Puck plugin is integrated through brittle CSS or unsupported overrides

**What goes wrong:** Overrides are used to force a media tab into Puck internals, internal class names are restyled, or plugin state remounts and loses media search.

**Prevention:**

- Use Puck 0.24.1's public `Plugin` contract (`name`, `label`, `icon`, `render`, `mobilePanelHeight`) and pass plugins to `<Puck plugins={[...]} />`.
- Verify custom plugins in the running editor rather than assuming `overrides.drawer` or `overrides.outline` supplies a tab.
- Keep media state in the panel's mounted hook; if Puck remounts plugin panels between tabs, lift only necessary session state to a stable parent or make remount refetch safely.
- Do not assume plugin rail placement; responsive design and actual runtime placement must be checked.
- Avoid `legacySideBarPlugin`, which has a different combined-components/outline model.

**Detection:**

- Rendering test asserts Media plugin metadata and `<Puck>` plugin wiring.
- Visual test checks Blocks, Outline, Media rail order and panel height at desktop/mobile widths.
- Tab away and back test preserves search or intentionally resets, and never mutates Puck data.

**Confidence:** HIGH for plugin types and available overrides based on Puck 0.24.1 installed declarations and official docs; MEDIUM for exact visual position and responsive behavior.

**Sources:**

- Puck installed types: `cms/node_modules/@puckeditor/core/dist/actions-0EHeGita.d.ts:840`
- Puck official Overrides API: https://puckeditor.com/docs/editor/api-reference/overrides

---

### Pitfall 11: Accessibility is an afterthought in a visually dense panel

**What goes wrong:** Cards use nested clickable divs, delete controls disappear on hover, search/loading/status changes are silent, or dialogs focus incorrectly.

**Prevention:**

- Use native `<button>` controls for upload, delete, retry, load-more, and search clear; do not recreate button behavior on a `<div>`.
- Give delete controls an accessible name containing the filename or ID, and confirm the operation.
- Use `alt` text for meaningful thumbnails; decorative thumbnails can use empty alt only when neighboring text supplies the asset name.
- Keep all controls visible or in a visible menu, with 24×24 px minimum targets and strong `:focus-visible` outlines.
- Use `aria-live="polite"`/`role="status"` for loading, result count, upload, delete, and pagination completion.
- For destructive confirmation, use a labeled modal/alert-dialog, trap focus, support Escape/Cancel, and restore focus to the next logical card/control after deletion.

**Detection:**

- Automated axe-like checks report no unlabeled buttons, missing dialog names, or live-region violations.
- Keyboard-only test reaches search, upload, each card action, load more, delete, Cancel, and confirmation.
- Screen-reader smoke test can distinguish card name/dimensions/delete action and hears completion.
- Zoom 200% and narrow viewport test show no clipped labels or horizontal overflow.

**Sources:**

- MDN ARIA button role: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/button_role
- WAI-ARIA Tabs: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/
- WCAG Focus Visible: https://www.w3.org/WAI/WCAG21/Understanding/focus-visible.html
- WCAG Status Messages: https://www.w3.org/WAI/WCAG21/Understanding/status-messages.html

**Confidence:** HIGH for native semantics and focus requirements.

---

### Pitfall 12: Skeletons and no-more/error states occupy the wrong scroll geometry

**What goes wrong:** Initial skeletons consume no height or use fixed equal cards, the end label disappears before a scroll event can settle, or error replaces the gallery and loses loaded items.

**Prevention:**

- Reserve skeleton card ratios and columns; show 6–12 realistic cards sized to the panel.
- Keep previously loaded cards visible during incremental loading and display a footer loading/error state.
- If initial fetch fails, show retry in the gallery area and retain no stale data.
- For incremental fetch failure, show the failed state and a manual Load more retry without automatically retrying forever.
- Stop at `next === null` and announce “No more images.”

**Detection:**

- Test initial loading, initial error/retry, incremental loading/error/retry, and exhausted-next cases.
- Verify that failed incremental load does not clear the existing cards or sentinel state.
- Test that skeleton space disappears without image/card overlaps.

**Confidence:** HIGH for state-model prevention.

---

## Minor Pitfalls

### Pitfall 13: Search sends whitespace or stale debounced text

**What goes wrong:** `search=   ` creates unnecessary requests, while URL state and API calls disagree on normalized text.

**Prevention:**

- Trim and omit `search` when empty; preserve raw input in the UI but pass normalized text to the API.
- Do not lower-case file names unless the API contract requires case-insensitive behavior.
- Make Enter apply the current raw/trimmed value immediately.

**Detection:**

- Parameterized tests assert whitespace produces no `search=` and a valid non-empty search produces encoded `search=`.

**Confidence:** HIGH.

---

### Pitfall 14: External URLs bypass SSRF/CORS/image fallback assumptions

**What goes wrong:** The backend can return a URL that is not directly image-loadable, cross-origin, signed/expiring, or uses HTTP while the CMS uses HTTPS. A card does not show an appropriate fallback.

**Prevention:**

- Treat URL fields as opaque persistent assets and test rendering through browser image loads.
- Use `onError` fallback UI; do not proxy or rewrite URLs unless the backend contract requires it.
- Do not store raw URL in Puck data or public data as part of this management milestone.

**Detection:**

- Tests for malformed URL, HTTP/HTTPS mismatch, expired signed URL, and image-load failure.
- Verify card fallback retains accessible filename/ID.

**Confidence:** MEDIUM due to missing payload data.

---

## Phase-Specific Warnings

| Phase Topic                   | Likely Pitfall                                                            | Mitigation                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Backend contract verification | Live response differs from the supplied envelope/fields or status details | First phase task: compare real list/upload/delete results with the supplied contracts and write representative Zod fixtures |
| Puck shell integration        | Unsupported tab placement or plugin remount                               | Add a minimal Puck plugin smoke test and runtime visual check before building gallery state                                 |
| Media API layer               | 204 JSON parsing, missing multipart boundaries, stale auth                | Extend `apiClient` for empty responses/FormData and 401 refresh; do not have media bypass auth                              |
| Search and pagination         | Stale list responses and sentinel duplicate requests                      | Implement request generations/cancel, query-key resets, one in-flight guard, and visible Load more fallback                 |
| Dimensions and masonry        | Layout shift and invalid metadata                                         | Reserve ratios, derive only when needed, cache safely, and test at multiple widths                                          |
| Upload and delete             | Duplicate writes, auth retries, missing confirmation                      | One-file operation state, confirmed delete, idempotency where backend supports it, per-action retry                         |
| Accessibility                 | Nested controls, hidden delete, silent status, lost focus                 | Native controls, live regions, dialog focus containment, visible focus and 24 px targets                                    |
| Puck isolation                | Accidental blob/insertion/Puck mutation                                   | Snapshot Puck data and assert zero `onChange` calls for all media operations                                                |
| Verification                  | Missing race/error coverage                                               | Add unit fixtures plus browser tests for rapid search, sentinel duplicates, 204 delete, and auth refresh                    |

## Sources

- Repository scope: `cms/.planning/PROJECT.md` and `cms/.planning/STATE.md` (HIGH confidence)
- Existing CMS API client/auth behavior: `cms/src/lib/api-client.ts` (HIGH confidence)
- Existing 204 deletion precedent and bug: `cms/src/features/editor/api/website-api.ts` (HIGH confidence)
- Existing temporary object-URL behavior: `cms/src/features/editor/components/MediaUploadField.tsx` (HIGH confidence)
- Existing server-search race handling: `cms/src/features/inquiries/hooks/useInquiriesTable.ts` (HIGH confidence)
- Puck 0.24.1 installed plugin declarations: `cms/node_modules/@puckeditor/core/dist/actions-0EHeGita.d.ts` (HIGH confidence)
- Puck overrides official docs: https://puckeditor.com/docs/editor/api-reference/overrides (MEDIUM/official)
- MDN FormData/multipart guidance: https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects (LOW provider classifier; official MDN primary source)
- MDN Intersection Observer guidance: https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API (LOW provider classifier; official MDN primary source)
- MDN ARIA button guidance: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/button_role (LOW provider classifier; official MDN primary source)
- WAI-ARIA Tabs, alertdialog, image, and status guidance (HIGH for requirements): https://www.w3.org/WAI/ARIA/apg/
