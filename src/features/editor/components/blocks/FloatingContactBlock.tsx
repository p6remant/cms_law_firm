import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createUsePuck, type PuckContext } from '@puckeditor/core';
import { EyeOff } from 'lucide-react';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import { SectionVisibilityToggle } from '@/features/editor/components/blocks/SectionVisibilityToggle';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import {
  useSelectBlock,
  useSelectedBlockToolbar,
} from '@/features/editor/hooks/useSelectedBlockToolbar';
import type {
  FloatingContactItem,
  FloatingContactPlatform,
  FloatingContactProps,
} from '@/features/editor/types';
import {
  FLOATING_CONTACT_BRAND,
  isExternalFloatingHref,
  resolveFloatingContactHref,
  resolveFloatingContactPlacementStyle,
  resolveFloatingContactProps,
} from '@/features/editor/utils/floating-contact-utils';
import { cn } from '@/lib/utils';

const usePuckSelector = createUsePuck();

type FloatingContactComponentProps = FloatingContactProps & {
  id: string;
  puck: PuckContext;
};

function WhatsAppIcon(): ReactNode {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function MessengerIcon(): ReactNode {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
      <path d="M12 0C5.373 0 0 4.975 0 11.111c0 3.498 1.744 6.616 4.472 8.652V24l4.086-2.242c1.09.301 2.246.464 3.442.464 6.627 0 12-4.975 12-11.111C24 4.975 18.627 0 12 0zm1.193 14.963l-3.056-3.259-5.963 3.259L10.732 8.1l3.131 3.259L19.752 8.1l-6.559 6.863z" />
    </svg>
  );
}

function ViberIcon(): ReactNode {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
      <path d="M11.398.002C9.473.028 5.553.344 3.069 2.823.209 5.862.02 11.165.002 12.641v.032c0 4.872 3.971 9.04 9.197 9.04h.038c4.975-.002 9.04-3.965 9.04-9.04v-.032c0-1.477-.205-6.78-3.068-9.818C12.76.344 8.84.028 6.915.002h-.004zm.012 1.655c1.68.023 4.953.308 6.98 2.462 2.373 2.523 2.557 7.053 2.557 8.356 0 3.95-3.216 7.17-7.165 7.172h-.032c-3.996 0-7.336-3.286-7.336-7.172v-.026c.016-1.303.2-5.833 2.574-8.356 2.027-2.154 5.3-2.44 6.98-2.462h.442zm-2.39 3.208c-.266.01-.53.08-.766.21-.73.39-1.22 1.24-1.38 1.81-.28.99-.09 2.28.42 3.64.5 1.34 1.35 2.76 2.45 3.94 1.12 1.2 2.46 2.17 3.86 2.72.71.28 1.35.4 1.9.36.55-.04 1.14-.28 1.53-.74.29-.34.45-.75.5-1.16.03-.24.01-.47-.05-.68l-1.03-2.42c-.12-.28-.34-.5-.63-.6-.29-.1-.61-.07-.87.08l-.9.53c-.2.12-.44.14-.66.06-.22-.08-.4-.24-.5-.45-.34-.68-.7-1.55-.74-2.03-.02-.22.04-.44.17-.62.13-.18.33-.3.55-.34l1.02-.18c.31-.05.57-.26.68-.55.11-.29.06-.62-.13-.86L14.03 5.5c-.17-.22-.42-.36-.7-.39-.09-.01-.19-.01-.28 0-.2.02-.39.08-.56.18-.4.24-.75.6-.99 1.02-.12.21-.26.4-.43.56-.17.16-.37.28-.58.35-.21.07-.43.09-.65.08z" />
    </svg>
  );
}

const PLATFORM_ICON: Record<FloatingContactPlatform, () => ReactNode> = {
  whatsapp: WhatsAppIcon,
  messenger: MessengerIcon,
  viber: ViberIcon,
};

function ContactButton({
  item,
  href,
  muted,
}: {
  item: FloatingContactItem;
  href: string | null;
  muted?: boolean;
}) {
  const brand = FLOATING_CONTACT_BRAND[item.platform];
  const Icon = PLATFORM_ICON[item.platform];
  const label = item.label?.trim() || brand.label;
  const className = cn(
    'inline-flex h-12 w-12 items-center justify-center rounded-full text-white shadow-md transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
    muted && 'opacity-45 grayscale'
  );
  const style = { backgroundColor: brand.background };

  if (!href) {
    return (
      <span className={className} style={style} title={label} aria-label={label}>
        <Icon />
      </span>
    );
  }

  const external = isExternalFloatingHref(href);
  return (
    <a
      href={href}
      className={className}
      style={style}
      title={label}
      aria-label={label}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
    >
      <Icon />
    </a>
  );
}

function FloatingContactStack({
  items,
  editing,
}: {
  items: FloatingContactItem[];
  editing: boolean;
}) {
  // In the editor, never render real anchors: `<a href>` steals pointer events
  // from Puck's drag/select hit target on the fixed FAB cluster. Show muted
  // spans instead; live links only belong on the public / preview path.
  const rendered = editing
    ? items.map((item) => {
        const href = item.hiddenOnSite ? null : resolveFloatingContactHref(item);
        return (
          <ContactButton
            key={item.id}
            item={item}
            href={null}
            muted={item.hiddenOnSite === true || !href}
          />
        );
      })
    : items
        .filter((item) => item.hiddenOnSite !== true)
        .map((item) => {
          const href = resolveFloatingContactHref(item);
          if (!href) return null;
          return <ContactButton key={item.id} item={item} href={href} />;
        });

  return <div className="flex flex-col-reverse items-center gap-3">{rendered}</div>;
}

function FloatingContactPublic(props: FloatingContactProps) {
  const hostRef = useRef<HTMLSpanElement>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [suppressChrome, setSuppressChrome] = useState(false);
  const resolved = resolveFloatingContactProps(props);

  // Resolve the body of the document that hosts this block. Template preview
  // portals Puck into an iframe; using the parent `document.body` would dock
  // the FAB stack on the CMS chrome instead of inside the preview frame.
  // Workspace/template *cards* also share the CMS document — never portal
  // (or show) fixed FABs from those thumbnails.
  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }
    if (host.closest('[data-cms-card-preview]')) {
      setSuppressChrome(true);
      setPortalTarget(null);
      return;
    }
    setSuppressChrome(false);
    setPortalTarget(host.ownerDocument.body);
  }, []);

  if (resolved.hiddenOnSite) {
    return null;
  }
  if (resolved.visibleItems.length === 0) {
    return null;
  }

  const placementStyle = resolveFloatingContactPlacementStyle(resolved);
  const stack = (
    <div
      data-cms-floating-contact="true"
      className="cms-floating-contact-root"
      style={placementStyle}
    >
      <FloatingContactStack items={resolved.items} editing={false} />
    </div>
  );

  // Portal to the host document body so ancestor overflow/transform cannot
  // turn `position: fixed` into page-bottom placement, while still docking
  // correctly inside iframe preview documents.
  return (
    <>
      <span ref={hostRef} hidden aria-hidden="true" data-cms-floating-contact-host="" />
      {!suppressChrome && portalTarget ? createPortal(stack, portalTarget) : null}
    </>
  );
}

/**
 * In-tree editor node is a zero-size placeholder only. Visible FABs + toolbar
 * live in `FloatingContactCanvasChrome` so root virtualization can unmount this
 * index without hiding quick-contact chrome.
 */
function FloatingContactEditor(_props: FloatingContactComponentProps) {
  return (
    <div
      data-cms-floating-contact-placeholder=""
      className="pointer-events-none h-0 w-0 overflow-hidden"
      aria-hidden="true"
    />
  );
}

function FloatingContactChromeInstance({ id }: { id: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const selectBlock = useSelectBlock(id);
  const updateProps = useBlockPropsUpdater(id);
  const { isToolbarOpen, closeToolbar } = useSelectedBlockToolbar(id);
  const liveProps = usePuckSelector((state) => {
    const item = state.getItemById(id) as { props?: Partial<FloatingContactProps> } | undefined;
    return item?.props;
  });
  const resolved = resolveFloatingContactProps(liveProps ?? {});

  const placementStyle = resolveFloatingContactPlacementStyle(resolved);

  return (
    <>
      <div
        ref={rootRef}
        data-cms-floating-contact="true"
        data-cms-floating-contact-id={id}
        className={cn(
          'cms-floating-contact-root',
          resolved.hiddenOnSite &&
            'outline-2 outline-dashed outline-amber-400 outline-offset-[-2px]'
        )}
        style={placementStyle}
        onPointerDown={(event) => {
          event.stopPropagation();
          selectBlock();
        }}
        onClick={(event) => {
          event.stopPropagation();
          selectBlock();
        }}
      >
        {resolved.hiddenOnSite ? (
          <span className="pointer-events-none absolute -top-7 right-0 z-40 inline-flex items-center gap-1.5 rounded bg-amber-100/95 px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-amber-800 select-none">
            <EyeOff aria-hidden="true" className="h-3.5 w-3.5" />
            Hidden on preview and site
          </span>
        ) : null}
        <FloatingContactStack items={resolved.items} editing />
      </div>

      <FloatingBlockToolbar
        anchorRef={rootRef}
        open={isToolbarOpen}
        onClose={closeToolbar}
        ariaLabel="Floating contact settings"
        label="Floating Contact"
        componentId={id}
        showReorder={false}
        showDuplicate={false}
        extraActions={
          <SectionVisibilityToggle
            hidden={resolved.hiddenOnSite}
            label="Floating Contact"
            onToggle={() => {
              updateProps({ hiddenOnSite: !resolved.hiddenOnSite });
            }}
          />
        }
      >
        {null}
      </FloatingBlockToolbar>
    </>
  );
}

/**
 * Always-mounted editor chrome for Floating Contact. Portals into the canvas
 * iframe body so root `_experimentalVirtualization` can unmount the in-tree
 * placeholder without hiding the FAB stack.
 */
export function FloatingContactCanvasChrome({ document }: { document?: Document }) {
  // Return a primitive so usePuckSelector identity checks stay stable; a fresh
  // array each call would re-render forever and trip max update depth.
  const floatingIdsKey = usePuckSelector((state) => {
    const content = state.appState.data.content;
    const ids: string[] = [];
    for (const node of content) {
      if (node.type !== 'FloatingContact') continue;
      const id = (node.props as { id?: unknown }).id;
      if (typeof id === 'string' && id) ids.push(id);
    }
    return ids.join('\0');
  });
  const floatingIds = floatingIdsKey ? floatingIdsKey.split('\0') : [];

  const portalTarget = document?.body ?? null;
  if (!portalTarget || floatingIds.length === 0) {
    return null;
  }

  return (
    <>
      {floatingIds.map((id) =>
        createPortal(<FloatingContactChromeInstance key={id} id={id} />, portalTarget)
      )}
    </>
  );
}

/**
 * Fixed bottom-right messaging FAB stack. Docks to the viewport via fixed
 * placement on the block root (and an ownerDocument.body portal on the public
 * path, so iframe template previews keep the stack inside the preview frame).
 * In the editor, visuals are owned by `FloatingContactCanvasChrome`.
 */
export function FloatingContactBlock(props: FloatingContactComponentProps) {
  if (!props.puck.isEditing) {
    return <FloatingContactPublic {...props} />;
  }
  return <FloatingContactEditor {...props} />;
}
