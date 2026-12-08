import type { ComponentData } from '@puckeditor/core';

/**
 * Returns updated component data with default props when a newly inserted
 * `TextNode` or `LinkNode` has neither `text` nor `content` children,
 * or `null` if no post-insert defaults are needed.
 *
 * Handling insert defaults via Puck's `onAction` callback instead of `resolveData`
 * avoids running Puck's async `resolveAndCommitData` pipeline across hundreds
 * of template `TextNode` / `LinkNode` items on editor mount.
 */
export function resolveInsertedTemplateNodeDefaults(item: ComponentData): ComponentData | null {
  const props = item.props as Record<string, unknown>;
  const hasContentChildren = Array.isArray(props.content) && props.content.length > 0;

  if (props.text !== undefined || hasContentChildren) {
    return null;
  }

  if (item.type === 'TextNode') {
    return {
      ...item,
      props: {
        ...item.props,
        tag: typeof props.tag === 'string' && props.tag.length > 0 ? props.tag : 'p',
        text: 'New text',
      },
    };
  }

  if (item.type === 'LinkNode') {
    return {
      ...item,
      props: {
        ...item.props,
        text: 'Link label',
        href: typeof props.href === 'string' && props.href.length > 0 ? props.href : '#',
      },
    };
  }

  return null;
}
