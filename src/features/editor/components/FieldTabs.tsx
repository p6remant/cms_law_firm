import { Children, type ReactNode } from 'react';
import { FieldTab } from '@puckeditor/core';

const hasVisibleNodes = (nodes: ReactNode): boolean => Children.toArray(nodes).length > 0;

type FieldTabsProps = {
  content?: ReactNode;
  appearance?: ReactNode;
  /**
   * The block's `layout` field. Rendered first inside the Style tab so Layout is
   * always the top group: padding, width and height are the controls people
   * reach for most often. The field is already a collapsible object field
   * labelled "Layout", so it supplies its own group header.
   */
  layout?: ReactNode;
  /** Optional collapsible Responsive breakpoint-override group rendered after appearance. */
  responsive?: ReactNode;
};

export function FieldTabs({ content, appearance, layout, responsive }: FieldTabsProps) {
  const showContent = hasVisibleNodes(content);
  const showAppearance =
    hasVisibleNodes(appearance) || hasVisibleNodes(layout) || hasVisibleNodes(responsive);

  return (
    <>
      {showContent && <FieldTab label="Content">{content}</FieldTab>}
      {showAppearance && (
        <FieldTab label="Style">
          {layout}
          {appearance}
          {responsive}
        </FieldTab>
      )}
    </>
  );
}
