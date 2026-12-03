# Phase 2: Media Browsing and Pagination - Context

**Gathered:** 2026-12-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Implement media-library browsing for image and video assets from the supplied website media API, server-side search through `search=`, and incremental loading by following the response's `next` value. Provide the agreed initial and additional-page skeleton states, with Search and Upload controls above the grid as required by MED-06. The Upload control is part of this phase's surface; upload behavior and deletion belong to Phase 4. Keep this phase focused on data loading and browsing behavior; the approved two-column card presentation belongs to Phase 3. Media management must remain isolated from Puck page data. Do not build or push application code without the user's explicit authorization.

</domain>

<decisions>
## Implementation Decisions

### Search behavior

- **D-01:** Debounce typed search by 300 ms, matching the existing CMS inquiry-search pattern.
- **D-02:** When a new debounced search request begins, clear results from the previous query and show the initial skeleton state.
- **D-03:** Send any non-empty search query; do not impose a minimum character count.
- **D-04:** Clearing the search field reloads the full library immediately, without waiting for the debounce.

### Incremental loading feedback

- **D-05:** Keep already loaded results visible while the next API page loads; append skeleton cards at the bottom.
- **D-06:** Show one row of additional-page skeleton cards (2 cards).
- **D-07:** Show one row of initial skeleton cards (2 cards), including when a new search starts.
- **D-08:** When the API response has no `next` value, stop loading without an end-of-library message.

### the agent's Discretion

No implementation area was explicitly delegated to the agent.

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and constraints

- `.planning/ROADMAP.md` — Phase 2 goal, requirements, and success criteria; the two-column gallery is assigned to Phase 3.
- `.planning/REQUIREMENTS.md` — MED-03, MED-04, and MED-06 define media filtering, `search=`, `next` pagination, and skeleton states.
- `.planning/PROJECT.md` — management-only boundary and the user's prohibition on building or pushing without explicit authorization.
- `.planning/research/SUMMARY.md` — supplied API envelope and unresolved API-contract questions, including media-type detection and `next` URL behavior.
- `.planning/phases/01-editor-media-shell/01-01-PLAN.md` — planned Media plugin and panel boundary that Phase 2 will extend.

### Existing CMS API and loading patterns

- `src/features/inquiries/api/inquiries-api.ts` — `apiClient`, `URLSearchParams`, query validation, and response validation patterns.
- `src/features/inquiries/types.ts` — example of a typed paginated response; its envelope differs from the media API.
- `src/features/inquiries/schemas.ts` — Zod validation patterns for paginated data.
- `src/features/inquiries/hooks/useInquiriesTable.ts` — 300 ms search debounce, first-page reset, and stale-request protection.
- `src/features/editor/hooks/useWebsites.ts` — mounted/request-generation guards for asynchronous responses.
- `src/features/editor/hooks/useVideoScrollPlay.ts` — existing native `IntersectionObserver` usage; it observes video visibility, not list pagination.

</canonical_refs>

<code_context>

## Existing Code Insights

### Reusable Assets

- `apiClient` via the existing feature API pattern — preserves the CMS's authenticated transport.
- Zod schemas and `URLSearchParams` usage in the inquiries feature — useful patterns for validating the media response and building `search=` requests.
- `IntersectionObserver` usage in `useVideoScrollPlay.ts` — a local example of observer setup and cleanup, though there is no existing infinite-list helper.

### Established Patterns

- Feature API modules validate inputs and response envelopes and surface request or validation errors rather than silently accepting malformed data.
- `useInquiriesTable.ts` debounces typed search by 300 ms, resets pagination when the query changes, and guards against stale responses with request IDs.
- `useWebsites.ts` uses mount and request-generation guards for asynchronous state updates.
- No shared infinite-query hook or existing CMS media feature was found in the codebase scout. The `cms/src/features/media/` directory was documented as empty before Phase 1 implementation.

### Integration Points

- Phase 1's Puck Media plugin and management panel are the intended host for the library.
- A media API module and browsing state should remain within `src/features/media/`; the panel should consume that state without gaining Puck data-selection or insertion behavior.

</code_context>

<specifics>
## Specific Ideas

- Search is server-side through `search=`; typed input uses the existing 300 ms debounce, while clearing is immediate.
- New search results replace the prior query's results and begin with one row of skeletons. Additional-page loading preserves current results and appends one row of skeletons.
- The supplied media item example has a `file` URL but no explicit MIME/content-type field. No file-type detection policy was selected during discussion; keep this as an open API-contract question for research/planning rather than assuming a detection rule.
- The approved two-column card grid, filename labels, thumbnails, and thumbnail-only video cards remain locked from earlier discussion and are assigned to Phase 3.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within Phase 2 scope.

</deferred>

---

_Phase: 02-media-browsing-and-pagination_
_Context gathered: 2026-12-03_
