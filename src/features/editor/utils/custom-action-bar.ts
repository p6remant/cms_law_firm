/**
 * Labels of the blocks whose name and duplicate/delete actions already live
 * inside their own floating toolbar. Puck's built-in action bar checks these
 * labels and stays hidden so the block shows a single bar.
 *
 * Keep in sync with the `label` values in `config/block-components.tsx`
 * (Image Box, Columns) and `config/puck-config.tsx` (Video Box, Map); Button and
 * Submit button live in `config/block-components.tsx`.
 */
export const CUSTOM_ACTION_BAR_LABELS: ReadonlySet<string> = new Set([
  'Image Box',
  'Video Box',
  'Map',
  'Columns',
  'Button',
  'Submit button',
  'Section',
  'Navbar',
  'Logo',
  'Divider',
  'Row & Stack',
  'Box',
  'Column',
  'Grid',
  'Nav Links',
  'Accordion',
  'Input',
  'Textarea',
  'Select',
  'Label',
  'Form',
  'Floating Contact',
]);
