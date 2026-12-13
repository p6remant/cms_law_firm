#!/usr/bin/env node
/**
 * Rewrites Template A/B fixtures with redundant render-time defaults omitted,
 * and regenerates compact gallery preview JSON (first 6 root content nodes).
 *
 * Usage:
 *   node scripts/normalize-template-defaults.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const templatesDir = path.join(__dirname, '../src/features/editor/templates');

const SHARED = {
  backgroundImage: '',
  backgroundImageOpacity: 100,
  backgroundPosition: 'center',
  overlayColor: '',
  overlayOpacity: 50,
};

const SECTION = {
  anchorId: '',
  background: 'none',
  backgroundColor: '',
  ...SHARED,
  heightMode: 'auto',
  borderWidth: 0,
  borderStyle: 'solid',
  borderSides: 'all',
  borderColor: '',
  borderRadius: 0,
  borderRadiusFull: false,
  boxShadow: 'none',
  contentWidth: 'full',
  widthMode: 'fill',
  position: 'static',
  overflow: 'visible',
};

const COLUMN = {
  gap: 0,
  horizontalAlign: 'stretch',
  verticalAlign: 'start',
  backgroundColor: '',
  borderWidth: 0,
  borderColor: '',
  borderRadius: 0,
  boxShadow: 'none',
  ...SHARED,
};

const MAP = {
  SectionBlock: SECTION,
  Navbar: SECTION,
  Hero: SECTION,
  Logos: SECTION,
  FormBlock: {
    backgroundColor: '',
    ...SHARED,
    heightMode: 'auto',
    borderStyle: 'solid',
    borderRadiusFull: false,
    widthMode: 'fill',
    position: 'static',
    overflow: 'visible',
  },
  ColumnBlock: COLUMN,
};

function isComp(value) {
  return (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    typeof value.type === 'string' &&
    value.props &&
    typeof value.props === 'object' &&
    !Array.isArray(value.props)
  );
}

function omitNode(node) {
  const defaults = MAP[node.type];
  const nextProps = {};
  for (const [key, value] of Object.entries(node.props)) {
    if (
      defaults &&
      Object.prototype.hasOwnProperty.call(defaults, key) &&
      Object.is(value, defaults[key])
    ) {
      continue;
    }
    if (Array.isArray(value) && value.length > 0 && isComp(value[0])) {
      nextProps[key] = value.map(omitNode);
    } else {
      nextProps[key] = value;
    }
  }
  return { ...node, props: nextProps };
}

function omitPage(data) {
  return {
    ...data,
    content: Array.isArray(data.content)
      ? data.content.map((node) => (isComp(node) ? omitNode(node) : node))
      : data.content,
  };
}

for (const file of ['template-a.json', 'template-b.json']) {
  const fullPath = path.join(templatesDir, file);
  const before = fs.readFileSync(fullPath, 'utf8');
  const parsed = JSON.parse(before);
  const next = { ...parsed, puckData: omitPage(parsed.puckData) };
  const preview = {
    ...next,
    puckData: {
      ...next.puckData,
      content: next.puckData.content.slice(0, 6),
    },
  };
  // Compact JSON for faster template fetch/parse in the editor and gallery.
  fs.writeFileSync(fullPath, `${JSON.stringify(next)}\n`);
  fs.writeFileSync(fullPath.replace(/\.json$/, '.preview.json'), `${JSON.stringify(preview)}\n`);
  const after = fs.readFileSync(fullPath, 'utf8');
  console.log(
    `${file}: ${before.length} → ${after.length} bytes (${(
      ((before.length - after.length) / before.length) *
      100
    ).toFixed(1)}% smaller); preview ${JSON.stringify(preview).length} bytes`
  );
}
