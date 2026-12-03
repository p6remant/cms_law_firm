# Roadmap: Multi-Tenant Legal Firm Website Builder

## v1.0 — Editor Media Library

## Overview

This milestone adds a dedicated, management-only media library to the CMS editor. Delivery proceeds from editor-shell integration, through verified API browsing and pagination, to the approved gallery presentation, and finally upload and confirmed deletion with visible operation feedback.

## Phases

- [ ] **Phase 1: Editor Media Shell** - Add the Media tab and keep media management isolated from Puck editing.
- [ ] **Phase 2: Media Browsing and Pagination** - Load, filter, and incrementally browse image and video assets.
- [ ] **Phase 3: Reference-Matched Media Grid** - Render the approved two-column card grid with safe thumbnails.
- [ ] **Phase 4: Media Actions and Feedback** - Upload, confirm deletion, and visibly report failures.

## Phase Details

### Phase 1: Editor Media Shell

**Goal**: Administrators can discover and open the Media tab in the editor without affecting Puck page data
**Depends on**: Nothing (first phase)
**Requirements**: MED-01, MED-02
**Success Criteria** (what must be TRUE):

1. An administrator can open Media beside Blocks and Outline in the editor's far-left mini-sidebar.
2. Browsing or using media controls leaves the active Puck field and page data unchanged.
3. Selecting or hovering over a media card does not insert or select that asset in Puck.
   **Plans**: 1/1 plans executed

- [x] 01-01-PLAN.md
      **UI hint**: yes

### Phase 2: Media Browsing and Pagination

**Goal**: Administrators can retrieve and search image and video assets with stable incremental loading
**Depends on**: Phase 1
**Requirements**: MED-03, MED-04, MED-06
**Success Criteria** (what must be TRUE):

1. The administrator sees only image and video assets returned for the website media library.
2. Entering a search query sends that query to the list API as `search=`.
3. Scrolling loads later results through the API's `next` value without stale or duplicate results.
4. Search and initial and additional loading states are indicated by controls and skeleton placeholders.
   **Plans**: TBD

### Phase 3: Reference-Matched Media Grid

**Goal**: Administrators can scan media in the approved compact two-column card layout
**Depends on**: Phase 2
**Requirements**: MED-05
**Success Criteria** (what must be TRUE):

1. Media appears in a regular two-column grid rather than a masonry layout.
2. Each card shows a thumbnail, filename label, and delete icon, without separate dimensions text.
3. Video cards show thumbnails or a safe fallback without inline playback.
   **Plans**: TBD
   **UI hint**: yes

### Phase 4: Media Actions and Feedback

**Goal**: Administrators can upload and delete media safely, with all request failures visible
**Depends on**: Phase 3
**Requirements**: MED-07, MED-08, MED-09
**Success Criteria** (what must be TRUE):

1. An administrator can upload image or video files through multipart upload with the selected file and a filename-derived name.
2. Starting deletion requires confirmation, and a successfully deleted card is removed from the library.
3. List, upload, and delete failures are visibly reported to the administrator.
4. Upload and delete behavior is verified against live success and error statuses, multipart details, and item metadata before it is considered complete.
   **Plans**: TBD
   **UI hint**: yes

## Progress

| Phase                            | Plans Complete | Status      | Completed |
| -------------------------------- | -------------- | ----------- | --------- |
| 1. Editor Media Shell            | 1/1            | In Progress | -         |
| 2. Media Browsing and Pagination | 0/TBD          | Not started | -         |
| 3. Reference-Matched Media Grid  | 0/TBD          | Not started | -         |
| 4. Media Actions and Feedback    | 0/TBD          | Not started | -         |
