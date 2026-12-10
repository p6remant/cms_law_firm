import type { ReactNode } from 'react';
import { FieldGroup } from '@puckeditor/core';

/**
 * A collapsible Style group for the right inspector. Puck's FieldGroup renders
 * nothing when it has no visible children, so a group can be declared
 * unconditionally.
 *
 * Groups start collapsed: Layout is the only one open by default, so a block
 * with six style groups does not open as a wall of controls.
 */
export function StyleGroup({
  label,
  id,
  children,
  defaultExpanded = false,
}: {
  label: string;
  id: string;
  children?: ReactNode;
  defaultExpanded?: boolean;
}) {
  return (
    <FieldGroup label={label} id={id} collapsible defaultExpanded={defaultExpanded}>
      {children}
    </FieldGroup>
  );
}
