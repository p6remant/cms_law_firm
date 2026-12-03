# Requirements: Editor Media Library

**Defined:** 2026-12-03
**Core Value:** Firm administrators can publish and maintain their own website without needing to edit code, while visitors see the correct firm's published site.

## v1 Requirements

### Editor Integration

- [x] **MED-01**: An administrator can open a Media tab in the editor's far-left mini-sidebar alongside Blocks and Outline.
- [x] **MED-02**: Browsing, uploading, and deleting media does not select or insert an asset into a Puck field or change page data.

### Media Browsing

- [ ] **MED-03**: An administrator can browse image and video assets from the supplied paginated media API; other media types are not shown.
- [ ] **MED-04**: An administrator can search the library, and the entered query is sent to the list API as `search=`.
- [ ] **MED-05**: Media appears in a two-column card grid matching the supplied reference, not a masonry layout. Each card shows a thumbnail, filename label, and delete icon. Video cards do not play inline; a safe placeholder is shown if a video thumbnail is unavailable. Dimensions are not shown as separate text.
- [ ] **MED-06**: Search and Upload controls appear above the grid. Scrolling loads later pages using the API's `next` value, and skeletons appear while the initial and additional results load.

### Media Actions

- [ ] **MED-07**: An administrator can upload image or video files through multipart POST to the supplied media endpoint, with the selected file in `file`, `name` derived from the filename, and the documented `is_deleted` and `deleted_at` metadata handled according to the verified API contract.
- [ ] **MED-08**: An administrator can start deletion from a card's delete icon; deletion uses the supplied DELETE endpoint only after confirmation, and a successfully deleted item is removed from the library.
- [ ] **MED-09**: List, upload, and delete failures are visibly surfaced to the administrator.

## Future Requirements

No future requirements are committed for this milestone.

## Out of Scope

| Feature                                                             | Reason                                                                                                   |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Selecting or inserting media into an active Puck field              | This milestone is for management-only browsing and actions.                                              |
| Media types other than images and videos                            | The user limited the library to images and videos.                                                       |
| Masonry layout or separate dimensions text                          | The user approved a two-column card grid matching the supplied reference, with a filename label instead. |
| Bulk actions, folders, cropping, and asset editing                  | These were not requested for the initial library.                                                        |
| Building or pushing application code without explicit authorization | The user asked to authorize that separately.                                                             |

## Traceability

| Requirement | Phase   | Status   |
| ----------- | ------- | -------- |
| MED-01      | Phase 1 | Complete |
| MED-02      | Phase 1 | Complete |
| MED-03      | Phase 2 | Pending  |
| MED-04      | Phase 2 | Pending  |
| MED-05      | Phase 3 | Pending  |
| MED-06      | Phase 2 | Pending  |
| MED-07      | Phase 4 | Pending  |
| MED-08      | Phase 4 | Pending  |
| MED-09      | Phase 4 | Pending  |

**Coverage:**

- v1 requirements: 9 total
- Mapped to phases: 9
- Unmapped: 0

---

_Requirements defined: 2026-12-03_
_Last updated: 2026-12-03 after user-approved layout and media scope_
