---
phase: '02'
slug: 'media-browsing-and-pagination'
status: draft
nyquist_compliant: false
wave_0_complete: false
created: '2026-12-03'
---

# Phase 02 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property               | Value                                        |
| ---------------------- | -------------------------------------------- |
| **Framework**          | Node.js `node:test`                          |
| **Config file**        | None — tests use `test-loader.mjs`           |
| **Quick run command**  | `npm test`                                   |
| **Full suite command** | `npm test`                                   |
| **Estimated runtime**  | Not measured; establish a baseline in Wave 0 |

---

## Sampling Rate

- **After every task commit:** Run `npm test`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** Not measured; establish a baseline in Wave 0

---

## Per-Task Verification Map

| Task ID   | Plan   | Wave | Requirement | Threat Ref | Secure Behavior                                                                                     | Test Type                  | Automated Command | File Exists | Status     |
| --------- | ------ | ---- | ----------- | ---------- | --------------------------------------------------------------------------------------------------- | -------------------------- | ----------------- | ----------- | ---------- |
| W0-MED-03 | Wave 0 | 0    | MED-03      | —          | Accept only backend-confirmed image/video items; do not infer an unverified type field              | unit                       | `npm test`        | ❌ Wave 0   | ⬜ pending |
| W0-MED-04 | Wave 0 | 0    | MED-04      | —          | Serialize only the intended search query to the configured API origin                               | unit                       | `npm test`        | ❌ Wave 0   | ⬜ pending |
| W0-MED-06 | Wave 0 | 0    | MED-06      | —          | Follow `next` without sending authenticated requests off-origin; suppress stale and duplicate pages | unit + manual scroll check | `npm test`        | ❌ Wave 0   | ⬜ pending |

_Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky_

---

## Wave 0 Requirements

- [ ] Add feature tests for media query serialization and response schema using sanitized fixtures.
- [ ] Add state tests for the exact 300 ms debounce boundary, immediate clear, and stale-generation suppression.
- [ ] Add pagination tests for following `next`, retaining search context, repeated sentinel callbacks, duplicate IDs, and a response with no `next`.
- [ ] Add tests for the agreed initial and additional skeleton states.
- [ ] Confirm the media type field or endpoint guarantee and capture a representative `next` URL fixture before locking those contract details.
- [ ] Measure the `npm test` baseline and update the estimated runtime and maximum feedback latency.

---

## Manual-Only Verifications

| Behavior                                                                          | Requirement | Why Manual                                                                          | Test Instructions                                                                                                                                                                      |
| --------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The scroll sentinel loads one additional page at a time in the actual Media panel | MED-06      | The effective scroll root and observer behavior depend on the rendered editor panel | In the editor, load the Media panel, scroll to the end of the current results, verify one `next` request at a time, and confirm loading skeletons append without hiding prior results. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s after Wave 0 measurement and confirmation
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
