# Project Research Summary

**Project:** CMS Editor Media Library
**Domain:** Authenticated media management embedded in a Puck visual editor
**Researched:** 2026-12-03
**Confidence:** MEDIUM

## User-Confirmed Scope Update

The user later clarified the layout and supported media. These decisions supersede conflicting masonry, image-dimension-label, and image-only recommendations elsewhere in this research snapshot:

- Support images and videos only.
- Use a two-column card grid matching the supplied reference, not masonry.
- Each card shows a thumbnail, filename label, and delete icon; do not show dimensions as separate text.
- Video cards use thumbnails without inline playback.
- Keep search and upload controls above the grid, infinite loading, skeletons, and confirmed deletion.

## Executive Summary

The milestone is a management-only media panel for CMS editors: it should browse, search, upload, and delete persistent website images and videos while leaving Puck page data untouched. The approved presentation is a two-column card grid matching the supplied reference, with thumbnails, filename labels, and delete icons. Use Puck 0.24.1's public custom-plugin API for the editor-shell tab, the existing React/TypeScript/Tailwind stack, native browser APIs, and the existing authenticated `apiClient`. No new runtime dependency is needed.

The media feature should be isolated under `src/features/media/`, with API boundary normalization, a query-safe pagination state, a two-column card grid, and a thin Puck plugin in `PuckEditor.tsx`. The highest implementation risks are divergence between the supplied API examples and live backend behavior, identifying supported image/video formats from the available item fields, sourcing video thumbnails, stale search/page responses, multipart header or required-field mistakes, and Puck placement. Verify live response/status details and runtime placement before making assumptions beyond the supplied contract.

The library is deliberately not an asset picker: clicking cards must not select or insert media into Puck fields, and media operations must not call Puck dispatch or mutate page data. Deletion must be confirmed, uploads must preserve an explicit operation state, and loading skeletons and request failures must be surfaced.

## Key Findings

### Recommended Stack

No package installation is recommended. Reuse React 19, TypeScript, Tailwind CSS 4, Puck 0.24.1, `fetch`, `FormData`, and `IntersectionObserver`. The shared API client needs one focused correction: omit `Content-Type: application/json` when the body is `FormData`, and handle `204` responses without calling `response.json()`. Use a regular two-column CSS grid; masonry and virtualization are not part of this milestone.

**Core technologies:**

- Puck `Plugin` / `plugins` API: editor mini-sidebar integration
- React/TypeScript: panel state, hooks, and typed API contracts
- Existing `apiClient`: bearer auth, refresh, list/upload/delete requests
- Tailwind CSS + CSS Grid: two-column media card gallery
- Zod: validate the supplied backend envelope and item fields against live responses
- `FormData` / `IntersectionObserver`: multipart upload and incremental loading

### Expected Features

**Must have (table stakes):**

- Dedicated Media tab alongside Blocks and Outline
- Management-only browse behavior; no Puck insertion or selection
- Image/video browsing and search, multipart upload, confirmed delete
- Infinite loading with initial/incremental skeletons and visible request failures
- Two-column thumbnail cards with filename labels and delete icons
- Safe fallbacks for missing or broken media

**Should have (differentiators):**

- Search and server pagination that preserve editor context
- Video-thumbnail fallback and filename labels
- Destructive confirmation and visible operation feedback

**Defer (v2+):**

- Image insertion/field replacement, bulk delete, asset editing/cropping, alt-text management
- Folder/tag taxonomy, sorting, favorites/usage, quotas, sharing, standalone route
- Masonry, separate dimensions text, drag reorder, persisted tab state, and Puck data changes

### Architecture Approach

Add a public Puck plugin in `PuckEditor.tsx`, then implement the feature independently under `src/features/media/`. `MediaLibraryPanel` composes search, upload, gallery, and state; `useMediaLibrary` owns search/reset/pagination and stale-response protection; `media-api.ts` owns transport and endpoint construction; Zod plus a view-model normalizer isolate the UI from backend field variants. Puck receives no media data and performs no dispatch or field mutation.

**Major components:**

1. Puck shell/plugin — registers the Media tab and renders the panel
2. Media library state/API — debounced search, pagination, upload, delete, stale guards
3. Gallery/card UI — two-column thumbnail cards, filename labels, skeletons, confirmation, and fallback states
4. Shared API client — multipart and 204-safe transport with existing auth refresh

### Critical Pitfalls

1. **Stale or duplicate responses** — use query/request generations, in-flight guards, aborts when available, and exact `next` URLs.
2. **Live API behavior may differ from the supplied examples** — verify the documented envelope and fields against real fixtures; confirm `file` URL semantics, image/video type detection, video thumbnail availability, and wrapped success/status details.
3. **Multipart/delete transport mistakes** — let the browser set multipart boundaries, omit JSON headers for `FormData`, and bypass JSON parsing on 204.
4. **Thumbnail stability and Puck coupling** — reserve preview space and snapshot Puck data to prove no mutation or insertion.
5. **Infinite-scroll regressions** — gate observer loads and prevent duplicate or stale page requests.

## Implications for Roadmap

### Phase 1: Contract and API Foundation

**Rationale:** Backend shape, upload field, pagination, and success bodies are the prerequisite dependencies for all durable types and UI.
**Delivers:** Representative list/upload/delete fixtures, Zod/view-model contracts, endpoint constants, and authenticated API functions.
**Addresses:** Stable media API, search, pagination, upload/delete behavior.
**Avoids:** Guessed envelopes, wrong IDs/URLs, multipart boundaries, and 204 parsing.

### Phase 2: Puck Shell Integration

**Rationale:** A minimal plugin should prove the editor-shell integration before gallery state and interaction work.
**Delivers:** Media plugin registration in `PuckEditor.tsx`, a thin panel shell, and desktop/mobile placement verification.
**Addresses:** Media tab discovery beside Blocks and Outline.
**Avoids:** Unsupported overrides/internal CSS and Puck remount or placement assumptions.

### Phase 3: Library State and Pagination

**Rationale:** Search and incremental loading depend on stable, testable state before visual components are built.
**Delivers:** Debounced `search=`, exact-`next` accumulation, stale-response protection, loading/error states, and refresh/delete state transitions.
**Addresses:** Search, infinite loading, skeleton behavior, and visible request failures.
**Avoids:** Out-of-order responses, duplicate sentinels, and pagination from guessed page numbers.

### Phase 4: Gallery and Management Actions

**Rationale:** Once state and contracts exist, the reference-matched presentation and destructive actions can be completed in one vertical UI slice.
**Delivers:** The approved two-column image/video card grid, thumbnail fallbacks, filename labels, upload UI, confirmed delete, and visible status feedback.
**Addresses:** Table-stakes browsing and CRUD without asset insertion.
**Avoids:** Missing thumbnail fallbacks, hidden delete actions, destructive silence, and Puck data mutation.

### Phase 5: Integration and Verification

**Rationale:** End-to-end confirmation is needed after Puck and media behavior are combined.
**Delivers:** Browser verification for auth, search, incremental loading, upload, delete confirmation, supported media previews, and Puck snapshot isolation.
**Addresses:** Production readiness and the remaining contract/UX questions.
**Avoids:** Race regressions, repeated writes, stale deleted cards, focus loss, and viewport-specific overflow.

### Phase Ordering Rationale

- Contract discovery and transport plumbing must precede components because permanent types and multipart behavior depend on verified payloads.
- Puck plugin integration should precede the full gallery to prove the public API and responsive rail placement early.
- State/pagination should be established before presentation so sentinel and stale-response bugs remain isolated and testable.
- Final end-to-end verification should cover Puck isolation, backend status variants, and the two-column card layout together.

### Research Flags

Phases likely needing deeper research during planning:

- **Phase 1:** Live response and status conformity, `next` URL format, and multipart requiredness/encoding
- **Phase 2:** Puck 0.24.1 runtime rail placement, remount behavior, and narrow/mobile behavior
- **Phase 5:** Real-browser status/error and media-preview verification

Phases with standard patterns (skip research):

- **Phase 3:** Established debounced search and server-pagination patterns already exist in the CMS
- **Phase 4:** Native controls, CSS Grid, and dialog patterns are documented and implementation-focused

## Confidence Assessment

| Area         | Confidence | Notes                                                                                                            |
| ------------ | ---------- | ---------------------------------------------------------------------------------------------------------------- |
| Stack        | MEDIUM     | Official/installed Puck and native browser APIs are verified; live media type and thumbnail behavior remain open |
| Features     | HIGH       | Scope and management-only behavior are explicit in PROJECT.md and confirmed research                             |
| Architecture | HIGH       | Puck plugin API and existing API client patterns are verified locally                                            |
| Pitfalls     | HIGH       | Repository and API behavior provide strong evidence for races, 204, blob URLs, and Puck isolation                |

**Overall confidence:** MEDIUM

### Open Contract Questions

These confirmed vs. unverified boundaries should be preserved in planning:

**User-confirmed:**

- The list response example uses `{ count, next, previous, results }`; each result has a string UUID `id`, `is_deleted`, `deleted_at`, `name`, `file`, `created_at`, `updated_at`, and `firm`.
- List queries use `search=` and pagination follows the supplied `next` link.
- Multipart upload uses `POST /api/v1.1/admin_user/website/media/` with the documented fields `is_deleted`, `deleted_at`, `name` (from the filename), and `file`.
- Delete endpoint is `DELETE /api/v1.1/admin_user/website/media/{id}/`.
- The library is management-only; clicking an image does not insert or select it into an active Puck field.

**Still unverified:**

- Whether live list responses conform exactly to the supplied example and whether `file` is directly usable as an image URL.
- The supplied item shape does not include a media-type or video-thumbnail field; confirm how image/video items and video thumbnails are identified or obtained.
- Whether `next` is absolute or relative and whether it includes encoded search state.
- Which documented multipart fields are required, whether `deleted_at` should be omitted or empty for a new item, and the upload success response/status.
- Upload success response/status: direct item, wrapped item, or empty/no-content.
- Delete success status and whether it returns a body.
- Other delete and upload status/error bodies and whether they provide retryable or validation details.
- Puck mini-sidebar placement: confirm the Media tab's exact left rail/far-left order and responsive behavior in the running 0.24.1 editor.

**Handling recommendation:** Capture representative list, upload, and delete responses. Validate them against the supplied field contract, add fixtures, and confirm URL/type/thumbnail/status behavior before UI implementation.

## Sources

### Primary

- `.planning/research/STACK.md`
- `.planning/research/FEATURES.md`
- `.planning/research/ARCHITECTURE.md`
- `.planning/research/PITFALLS.md`
- `.planning/PROJECT.md`
- Installed Puck 0.24.1 package declarations and plugin implementation
- Existing `src/lib/api-client.ts`, media utilities, and Puck editor source

### External/Official

- Puck Plugin API and Puck component API
- MDN Fetch/FormData, IntersectionObserver, and natural dimensions guidance
- WAI-ARIA Tabs/alert-dialog patterns and WCAG image/status/focus guidance

---

_Research completed: 2026-12-03_
_Ready for roadmap: yes_
