# Multi-Tenant Legal Firm Website Builder

## What This Is

This product lets law-firm administrators create and manage firm websites through a visual CMS, then serves each published site to visitors using the firm's domain. The workspace contains a Vite/React CMS editor and a separate Next.js public-site renderer.

## Core Value

Firm administrators can publish and maintain their own website without needing to edit code, while visitors see the correct firm's published site.

## Requirements

### Validated

- ✓ Administrators can sign in to the CMS and manage website records.
- ✓ Administrators can select templates and edit website pages in the Puck visual editor.
- ✓ Administrators can preview and publish websites.
- ✓ The public renderer resolves a published website for the requesting firm domain.
- ✓ Administrators can review contact inquiries in the CMS.

### Active

- [ ] Administrators can browse, search, upload, and delete website images from a media library inside the editor.
- [ ] The library displays image dimensions, uses an infinite-loading masonry layout, and provides loading skeletons.

### Out of Scope

- Inserting or selecting a library image into the currently active editor field — this milestone is for media management only.
- Building or pushing application code before the user explicitly authorizes it.

## Context

- The CMS is in `cms/`; it uses React, TypeScript, TanStack Router, and `@puckeditor/core`.
- The public renderer lives in the sibling `public-instance/` application and consumes published Puck data.
- Existing root `.gsd/` artifacts record earlier editor and inquiries work. They are historical context; GSD resolves the active planning root to `cms/.planning/`.
- `cms/src/features/media/` is currently empty. The editor's existing `MediaUploadInput` creates a temporary browser object URL rather than persisting the selected file to the backend.
- The backend is external. The media-list and upload endpoints are supplied by the user; delete uses `DELETE /api/v1.1/admin_user/website/media/{id}/`.

## Constraints

- **Compatibility**: Keep media URLs usable by the existing CMS editor and public renderer; do not change the published Puck data contract without a demonstrated need.
- **Backend contract**: Use the existing admin media endpoint, `search=` list parameter, multipart file upload, and the specified delete endpoint.
- **User authorization**: Do not build or push application code until the user explicitly says to do so.
- **Scope**: This tracked milestone targets the CMS editor media library, not a standalone media-management route.

## Key Decisions

| Decision                                                                                     | Rationale                                                                | Outcome     |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ----------- |
| Put media management in the editor's left mini-sidebar                                       | It keeps media browsing alongside the existing Blocks and Outline tools. | — Pending   |
| Treat this milestone as management-only; do not insert a selected image into an active field | The user selected this behavior during scope clarification.              | ✓ Confirmed |
| Start the first tracked CMS milestone at v1.0 using the existing `.gsd/` history as context  | The CMS repository has no active `.planning/` project yet.               | ✓ Confirmed |

## Current Milestone: v1.0 Editor Media Library

**Goal:** Give CMS editors a dedicated media-management tab inside the editor so they can browse, search, upload, and delete website images without leaving the editing workspace.

**Target features:**

- A Media tab alongside Blocks and Outline in the editor's far-left mini-sidebar.
- A searchable masonry-style gallery with image dimensions, infinite scroll, and loading skeletons.
- Multipart upload and deletion through the supplied admin media API.

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition:**

1. Move validated requirements to Validated and record the phase.
2. Move invalidated requirements to Out of Scope with a reason.
3. Add newly emerged requirements and significant decisions.
4. Confirm that the product description and core value remain accurate.

**After each milestone:**

1. Review all sections and the core value.
2. Audit Out of Scope reasons and constraints.
3. Update Context with the current project state.

---

_Last updated: 2026-12-03 after initializing CMS planning from legacy `.gsd/` context_
