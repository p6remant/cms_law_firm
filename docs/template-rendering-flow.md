# Slow Template Rendering in Puck Editor: Causes & Clean Implementation

This document explains why `template-a.json` and `template-b.json` take a long time to parse and render inside the **Puck Editor** (causing the second loader to stay visible), and how to fix it cleanly while keeping the existing `POST` → `id` → `GET` API flow unchanged.

---

## 1. Current Flow (Where the Delay Actually Happens)

```text
[1. /templates Page]
  Loads static template-a.json & template-b.json
        │
        ▼
[2. Click "Use template"]
  POST /website/ saves template JSON -> returns website.id
  Navigates to /editor/$id
        │
        ▼
[3. Loader 1: "Loading website..."]
  GET /website/:id/ returns saved website JSON (fast / normal)
        │
        ▼
[4. Loader 2: Puck Editor JSON Parsing & HTML Mounting (SLOW)]
  a) walkAppState() flattens & indexes hundreds of JSON nodes + slots
  b) AutoFrame creates <iframe> and mirrors CSS + Google Fonts
  c) Puck mounts hundreds of Draggable + DropZone + InlineText wrappers
  d) resolveAndCommitData() re-walks all TextNode & LinkNode items
        │
        ▼
[5. Template Finally Appears in Puck Canvas]
```

---

## 2. Why Puck Is Slow at Parsing JSON & Rendering HTML

In a normal React page (`<Render>`), rendering 500 HTML tags (`<div>`, `<p>`, `<a>`) takes a few milliseconds. Inside `<Puck>`, **every JSON node is treated as a full interactive editor block**, not a simple HTML tag.

### Cause 1: HTML Tags Are Stored as Hundreds of Atomic Puck Components (`template-a.json`, `template-b.json`)

Instead of storing 10–15 page sections, the template JSONs store raw HTML structure (`div`, `p`, `span`, `h3`, `li`, `a`) as individual `Container`, `TextNode`, and `LinkNode` Puck components:

- **`template-a.json`:** **568 Puck components** nested up to **10 levels deep** (`328 TextNode`, `207 Container`, `21 LinkNode`, etc.).
- **`template-b.json`:** **211 Puck components** nested up to **6 levels deep** (`81 Container`, `70 TextNode`, `28 ImageNode`, `17 LinkNode`, etc.).

### Cause 2: Slot & JSON Flattening Explosion During `walkAppState` (`puck-config.tsx`)

- `Container`, `TextNode`, and `LinkNode` **all** declare `content: { type: 'slot' }` in `puck-config.tsx`.
- Even when a `TextNode` only has plain `text`, Puck automatically initializes `content: []` and registers a separate slot zone in `indexes.zones` (**556 registered slot zones** in Template A!).
- On load, Puck synchronously runs `stripSlots` + `flat.flatten()` on every node's `props` (including large nested `styles.classes` and `styles.vars` objects) to build `indexes.nodes`, and then runs `flat.unflatten()` again while rendering every single node.

### Cause 3: Heavy Editor DOM Wrappers & Layout Thrashing Per Node

For **each** of the 211–568 JSON nodes, Puck mounts heavy React/DOM layers inside the canvas `<iframe>`:

1. **`DraggableComponent`:** Registers `@dnd-kit` drag sensors, attaches DOM event listeners, and calls `window.getComputedStyle()` on mount for every block (triggering repeated browser style/layout recalculations across hundreds of nodes).
2. **`DropZone`:** Mounts `@dnd-kit` `useDroppable` zones for every rendered `Container` (`239` active dropzones in Template A, `73` in Template B).
3. **`InlineTextField` (`contentEditable: true`):** Mounts an editable `<span>` wrapper, `registerOverlayPortal()`, and input/focus/hover listeners for **350+ text fields** at once.
4. **React `<StrictMode>` (`src/main.tsx`):** Doubles all component renders and `useEffect` setups in development mode.

### Cause 4: `resolveData` on `TextNode` & `LinkNode` Re-Walks the Entire Tree After Mount (`puck-config.tsx`)

- `TextNode` and `LinkNode` define `resolveData` only to populate default text when newly inserted (`trigger === 'insert'`).
- Right after `<Puck>` mounts, Puck runs `resolveAndCommitData()`, which walks all 568 nodes and executes async `resolveComponentData` + `deepEqual` checks + Zustand store updates for **every `TextNode` and `LinkNode` (349 nodes in Template A)**.

### Cause 5: External Font Import in `puck.css`, Iframe Stylesheet Wait & Live Embedded Iframes (`PuckEditor.tsx`, `TemplateNodeRenderer.tsx`)

- `PuckEditor.tsx` previously imported `@puckeditor/core/puck.css`, whose first line is `@import "https://rsms.me/inter/inter.css";`. Per the official Puck Styling docs, `@puckeditor/core/no-external.css` should be used to exclude external font imports.
- `<Puck>` defaults to `iframe={{ waitForStyles: true }}`, keeping **Loader 2** (`_PuckCanvas-loader`) spinning until cloned `<head>` stylesheets (including `rsms.me/inter/inter.css` and Google Fonts) finish loading inside `#preview-frame`.
- `MapEmbed` in `template-b.json` mounts a live Google Maps `<iframe>` inside Puck's editor `<iframe>`, adding extra HTML/network parsing work during canvas mount.

---

## 3. Clean & Simple Implementation Plan

```text
[Goal: Keep APIs Unchanged, Make Puck Parse & Render Fast]
        │
        ├── 1. Reduce Puck tree to Section-Level Blocks (~12–15 nodes instead of 568)
        │      Move static inner HTML (div/p/span) inside React section components
        │
        ├── 2. Remove unused slot fields & resolveData on TextNode / LinkNode
        │      Eliminates 300+ extra slot zones & post-mount store updates
        │
        ├── 3. Enable Puck Virtualization + Non-Blocking Iframe Styles
        │      Mounts only visible viewport sections first; hides spinner immediately
        │
        └── 4. Memoize Puck overrides, use selector hooks & static Map placeholder
               Prevents extra re-renders and nested iframe lag while editing
```

---

### Step 1: Configure `<Puck>` for Fast Canvas Mounting (`src/features/editor/components/PuckEditor.tsx`)

1. **Enable root virtualization (`_experimentalVirtualization`)** so Puck only mounts blocks currently in the viewport instead of all sections at once.
2. **Set `iframe={{ enabled: true, waitForStyles: false }}`** so Puck's second loader does not hang on external font stylesheets inside the iframe.
3. **Memoize `overrides` and `metadata`** with `useMemo`, and replace bare `usePuck()` in `EditorHeaderTitle` / `BlockResizeOverlay` with selector-based `createUsePuck()`.

```tsx
const PUCK_IFRAME_CONFIG = {
  enabled: true,
  waitForStyles: false,
} as const;
```

```tsx
<Puck
  config={puckConfig as PuckCoreConfig}
  data={initialData}
  iframe={PUCK_IFRAME_CONFIG}
  _experimentalFullScreenCanvas
  _experimentalVirtualization
  metadata={editorMetadata}
  onAction={handlePuckAction}
  onChange={handlePuckChange}
  overrides={editorOverrides}
/>
```

---

### Step 2: Remove `resolveData` From `TextNode` and `LinkNode` (`src/features/editor/config/puck-config.tsx`)

1. **Delete `resolveData` from `TextNode` and `LinkNode`** in `puck-config.tsx` so Puck skips running async `resolveComponentData`, `deepEqual`, and store updates across hundreds of nodes on initial load.
2. **Handle newly inserted `TextNode` / `LinkNode` defaults in `<Puck onAction>`** (only runs once when a user drags a new component into the canvas):

```ts
const handlePuckAction = useCallback((action: PuckAction, appState: AppState) => {
  // Only runs when user manually inserts a new block; zero cost on initial template load
}, []);
```

_(Even simpler: hide internal helper nodes `Container`, `TextNode`, `LinkNode`, `ImageNode` under `categories.other` with `defaultProps: { tag: 'p', text: 'New text' }` when they are not meant to be dragged standalone.)_

---

### Step 3: Render Lightweight Placeholders for Heavy Embeds in Edit Mode (`src/features/editor/components/TemplateNodeRenderer.tsx`)

In `TemplateMapEmbed`, avoid mounting a live Google Maps `<iframe>` inside Puck's editor canvas (`isEditing === true`), while keeping the live map in `/preview/$id` and published pages:

```tsx
{
  preview || isEditing || !resolvedSrc ? (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#eceae6] text-[#666666]">
      <MapPin className="h-7 w-7 text-[#b5966d]" aria-hidden="true" />
      <span className="text-xs font-medium">{title}</span>
    </div>
  ) : (
    <iframe title={title} src={resolvedSrc} loading="lazy" className="h-full w-full border-0" />
  );
}
```

---

### Step 4: Replace Deep `Container`/`TextNode` Trees With Section-Level Blocks (`template-a.json`, `template-b.json`)

This is the **biggest structural improvement** for both JSON parsing and HTML rendering:

1. **Already fast sections (keep this pattern):**
   Blocks like `NavHeader`, `HeroSlider`, `OrbitalShowcase`, `AccordionList`, `TabbedAccordion`, `TeamGrid`, `SkillBars`, `CaseStudiesCarousel`, `TestimonialCarousel`, `Contact1`, and `Footer2` are **single Puck components** that render normal React HTML internally and expose clean editable fields (`text`, `textarea`, `array`). Each counts as **1 Puck node** with **0 DropZones**.
2. **Slow sections to convert:**
   Sections currently built out of dozens of nested `Container` → `Container` → `TextNode` → `LinkNode` slots (such as the Firm History timeline, Foreword section, Judgment Archive table/list, Topbar, Core Principles cards, Practice Areas 6-card grid, Counter Stats strip, and Chambers Directory) should be converted into **section-level components** in `TemplateNodeRenderer.tsx` + `puck-config.tsx`.
3. **Move static Tailwind `styles.classes` out of JSON into component defaults:**
   Removing repeated `styles.classes` objects from every JSON node drastically reduces `flat.flatten()` / `flat.unflatten()` work during Puck's JSON parsing step.

```text
Before (Current JSON):
  14–23 top sections -> 211 to 568 Puck components + up to 556 indexed slot zones
  (Slow walkAppState JSON flattening + hundreds of @dnd-kit DOM wrappers)

After (Section-Level JSON):
  12–15 top sections -> 12 to 15 Puck components + 0 nested slot zones
  (Instant JSON parse + plain React HTML inside each section)
```
