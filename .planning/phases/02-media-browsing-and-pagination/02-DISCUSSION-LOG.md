# Phase 2: Media Browsing and Pagination - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-03
**Phase:** 02-Media Browsing and Pagination
**Areas discussed:** Search while loading, Next-page loading skeletons

---

## Search while loading

### Search request timing

| Option             | Description                                                                     | Selected |
| ------------------ | ------------------------------------------------------------------------------- | -------- |
| Debounce by 300 ms | Matches the existing inquiry search pattern and avoids a request per keystroke. | ✓        |
| Search immediately | Send a new request for every input change.                                      |          |
| Search on Enter    | Wait for explicit submission before requesting results.                         |          |

**User's choice:** Debounce typed search by 300 ms.
**Notes:** This matches the existing CMS inquiry-search pattern.

### Results during a new search

| Option                                          | Description                                                                | Selected |
| ----------------------------------------------- | -------------------------------------------------------------------------- | -------- |
| Clear old results and show initial skeletons    | Avoids showing matches for a previous query under the current search text. | ✓        |
| Keep old results until the new response arrives | Feels continuous, but old matches remain visible briefly.                  |          |

**User's choice:** Clear old results and show initial skeletons when the new debounced request begins.
**Notes:** No additional rationale provided.

### Short queries

| Option                         | Description                                            | Selected |
| ------------------------------ | ------------------------------------------------------ | -------- |
| Send any non-empty query       | No arbitrary minimum; the server decides what matches. | ✓        |
| Wait for at least 2 characters | Fewer requests, but short names cannot be searched.    |          |

**User's choice:** Send any non-empty search query.
**Notes:** No minimum character count.

### Clearing search

| Option                       | Description                                                                  | Selected |
| ---------------------------- | ---------------------------------------------------------------------------- | -------- |
| Reload immediately           | Clearing is an explicit action, so restore the full library without waiting. | ✓        |
| Use the same 300 ms debounce | Keep all query changes on one timing rule.                                   |          |

**User's choice:** Reload the full library immediately when search is cleared.
**Notes:** No additional rationale provided.

---

## Next-page loading skeletons

### Existing results during loading

| Option                                                       | Description                                                        | Selected |
| ------------------------------------------------------------ | ------------------------------------------------------------------ | -------- |
| Keep results visible and append skeleton cards at the bottom | Preserves context and signals incremental loading.                 | ✓        |
| Replace the list with skeletons                              | Simpler loading state, but hides already loaded media temporarily. |          |

**User's choice:** Keep loaded results visible and append skeleton cards at the bottom.
**Notes:** Applies only to additional-page loading; new searches clear prior results.

### Additional-page skeleton count

| Option                  | Description                                                   | Selected |
| ----------------------- | ------------------------------------------------------------- | -------- |
| One row (2 cards)       | Shows activity without adding a large placeholder block.      | ✓        |
| Two rows (4 cards)      | More prominent loading feedback.                              |          |
| Match the API page size | Fill roughly the number of items expected from that response. |          |

**User's choice:** Show one row (2 cards) for each additional-page request.
**Notes:** No additional rationale provided.

### Initial skeleton count

| Option                    | Description                                             | Selected |
| ------------------------- | ------------------------------------------------------- | -------- |
| One row (2 cards)         | Minimal placeholders, less visual weight.               | ✓        |
| Three rows (6 cards)      | Makes the initial grid loading state clear.             |          |
| Fill the visible viewport | Adjust placeholder count to the available panel height. |          |

**User's choice:** Show one row (2 cards) during initial loading and new searches.
**Notes:** No additional rationale provided.

### End of the result set

| Option                        | Description                               | Selected |
| ----------------------------- | ----------------------------------------- | -------- |
| End quietly                   | Stop loading without adding extra copy.   | ✓        |
| Show “You’ve reached the end” | Make the finite result boundary explicit. |          |

**User's choice:** Stop quietly when the API reports no `next` page.
**Notes:** No additional rationale provided.

## the agent's Discretion

None recorded.

## Deferred Ideas

None.
