import { useRef } from 'react';
import { EyeOff } from 'lucide-react';
import { type PuckContext, type SlotComponent } from '@puckeditor/core';
import { BackgroundLayers } from '@/features/editor/components/BackgroundLayers';
import { EditorSlotBox } from '@/features/editor/components/EditorSlotBox';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import { SectionBlockToolbar } from '@/features/editor/components/blocks/SectionBlockToolbar';
import { SectionVisibilityToggle } from '@/features/editor/components/blocks/SectionVisibilityToggle';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type {
  SectionBackground,
  SectionBlockProps,
  SectionBorderSide,
  SectionBorderStyle,
  SectionContentAlign,
  SectionContentWidth,
  SectionHeightMode,
} from '@/features/editor/types';
import { sanitizeAnchorId } from '@/features/editor/utils/anchor-utils';
import {
  clampSectionBorderRadius,
  clampSectionBorderWidth,
  normalizeSectionBackground,
  normalizeSectionBorderSide,
  normalizeSectionBorderStyle,
  normalizeSectionContentWidth,
  normalizeSectionHeightMode,
  resolveSectionStyle,
  resolveSectionSurfaceClass,
} from '@/features/editor/utils/section-utils';
import {
  resolveResponsiveVisibilityClass,
  resolveSectionResponsiveProps,
} from '@/features/editor/utils/responsive-utils';
import { cn } from '@/lib/utils';

/**
 * Puck replaces slot arrays with stable slot components at render time, so the
 * block consumes `items` as a component rather than as the stored array.
 */
type SectionBlockContentProps = Omit<SectionBlockProps, 'items'> & {
  items?: SlotComponent;
};

type SectionBlockComponentProps = SectionBlockContentProps & {
  id: string;
  puck: PuckContext;
  /** Block name shown in the floating toolbar. Defaults to `Section`. */
  toolbarLabel?: string;
};

type ResolvedSectionProps = {
  anchorId: string;
  background: SectionBackground;
  backgroundColor: string;
  borderWidth: number;
  borderStyle: SectionBorderStyle;
  borderSides: SectionBorderSide;
  borderColor: string;
  borderRadius: number;
  borderRadiusFull: boolean;
  heightMode: SectionHeightMode;
  contentAlign?: SectionContentAlign;
  contentWidth: SectionContentWidth;
  position: NonNullable<SectionBlockProps['position']>;
  insetTop?: number;
  insetRight?: number;
  insetBottom?: number;
  insetLeft?: number;
  zIndex?: number;
  overflow: 'visible' | 'hidden';
  boxShadow: NonNullable<SectionBlockProps['boxShadow']>;
  widthMode: NonNullable<SectionBlockProps['widthMode']>;
  hiddenOnSite: boolean;
};

/**
 * Normalizes the stored content alignment. Anything unrecognised keeps the
 * legacy behaviour (each block positions itself), which is why the value can
 * stay undefined.
 */
function normalizeSectionContentAlign(value: unknown): SectionContentAlign | undefined {
  return value === 'start' || value === 'center' || value === 'end' ? value : undefined;
}

const CONTENT_ALIGN_CLASS: Record<SectionContentAlign, string> = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
};

/**
 * Classes for the element that directly holds the section's blocks. Left
 * undefined when no alignment was chosen so existing sections keep their layout.
 */
function sectionContentClass(contentAlign?: SectionContentAlign): string | undefined {
  if (!contentAlign) {
    return undefined;
  }

  // `cms-section-content` lets the section own placement: auto margins on the
  // blocks would otherwise override the flex alignment.
  return cn('cms-section-content flex flex-col', CONTENT_ALIGN_CLASS[contentAlign]);
}

/**
 * Slot classes shared by the editor and published render. `cms-section-slot`
 * marks the empty drop area so the placeholder can be a dotted outline without
 * the default filled background; the alignment classes are added on top when a
 * preset is set.
 */
function sectionSlotClass(contentAlign?: SectionContentAlign): string {
  return cn('cms-section-slot', sectionContentClass(contentAlign));
}

/**
 * Classes for the element between the section band and its blocks. `page`
 * reuses the shared page container so the content lines up with every other
 * block, while `narrow` caps the content to a centred reading column. In both
 * cases the section background still paints edge to edge.
 */
function sectionContentWidthClass(contentWidth?: SectionContentWidth): string | undefined {
  if (contentWidth === 'page') {
    return 'cms-page-container';
  }
  if (contentWidth === 'narrow') {
    return 'mx-auto w-full max-w-3xl px-6 sm:px-8 lg:px-12';
  }
  return undefined;
}

/** Positioned so the content paints above the background layers. */
const SECTION_INNER_CLASS = 'relative flex min-h-0 flex-1 flex-col';

/**
 * Normalizes stored props on read so pages saved before these properties existed
 * still render with the documented defaults.
 */
function resolveSectionProps(props: Partial<SectionBlockProps>): ResolvedSectionProps {
  return {
    anchorId: props.anchorId ?? '',
    background: normalizeSectionBackground(props.background),
    backgroundColor: props.backgroundColor ?? '',
    borderWidth: clampSectionBorderWidth(props.borderWidth),
    borderStyle: normalizeSectionBorderStyle(props.borderStyle),
    borderSides: normalizeSectionBorderSide(props.borderSides),
    borderColor: props.borderColor ?? '',
    borderRadius: clampSectionBorderRadius(props.borderRadius),
    borderRadiusFull: props.borderRadiusFull === true,
    heightMode: normalizeSectionHeightMode(props.heightMode),
    contentAlign: normalizeSectionContentAlign(props.contentAlign),
    contentWidth: normalizeSectionContentWidth(props.contentWidth),
    position: props.position ?? 'static',
    insetTop: props.insetTop,
    insetRight: props.insetRight,
    insetBottom: props.insetBottom,
    insetLeft: props.insetLeft,
    zIndex: props.zIndex,
    overflow: props.overflow === 'hidden' ? 'hidden' : 'visible',
    boxShadow: props.boxShadow ?? 'none',
    widthMode: props.widthMode === 'fit' ? 'fit' : 'fill',
    hiddenOnSite: props.hiddenOnSite === true,
  };
}

function SectionBlockPublic({ items, layout, ...props }: SectionBlockContentProps) {
  const resolved = resolveSectionProps(props);

  // A section switched off in the toolbar keeps its content and props but is
  // dropped from preview and the published page. The editor branch below never
  // hides it, so it can always be switched back on.
  if (resolved.hiddenOnSite) {
    return null;
  }

  const resolvedAnchorId = sanitizeAnchorId(resolved.anchorId);
  const contentClass = sectionContentClass(resolved.contentAlign);
  const contentWidthClass = sectionContentWidthClass(resolved.contentWidth);
  const responsiveSection = resolveSectionResponsiveProps(props.responsive);
  const responsiveVisibilityClass = resolveResponsiveVisibilityClass(props.responsive, false);
  const Slot = items;
  const slot = Slot ? <Slot className={contentClass} /> : null;

  return (
    <section
      id={resolvedAnchorId || undefined}
      className={cn(
        'relative',
        resolved.widthMode === 'fit' ? 'w-fit' : 'w-full',
        resolveSectionSurfaceClass(resolved.background),
        responsiveSection.className,
        responsiveVisibilityClass
      )}
      style={{ ...resolveSectionStyle({ ...resolved, layout }), ...responsiveSection.style }}
    >
      <BackgroundLayers {...props} />
      <div className={SECTION_INNER_CLASS}>
        {contentWidthClass ? <div className={contentWidthClass}>{slot}</div> : slot}
      </div>
    </section>
  );
}

function SectionBlockEditor({
  id,
  puck,
  layout,
  toolbarLabel = 'Section',
  ...props
}: Omit<SectionBlockComponentProps, 'items'>) {
  const rootRef = useRef<HTMLElement>(null);
  const updateProps = useBlockPropsUpdater(id);
  const { isSelected, isToolbarOpen, closeToolbar } = useSelectedBlockToolbar(id);

  const resolved = resolveSectionProps(props);
  const resolvedAnchorId = sanitizeAnchorId(resolved.anchorId);
  const contentWidthClass = sectionContentWidthClass(resolved.contentWidth);
  const responsiveSection = resolveSectionResponsiveProps(props.responsive);
  const responsiveVisibilityClass = resolveResponsiveVisibilityClass(props.responsive);

  return (
    <>
      <section
        ref={rootRef}
        id={resolvedAnchorId || undefined}
        className={cn(
          'relative',
          resolved.widthMode === 'fit' ? 'w-fit' : 'w-full',
          resolveSectionSurfaceClass(resolved.background),
          responsiveSection.className,
          responsiveVisibilityClass,
          // Hidden sections stay on the canvas so they can be switched back on;
          // the dashed amber frame is the only difference from a live section.
          resolved.hiddenOnSite &&
            'outline-2 outline-dashed outline-amber-400 outline-offset-[-2px]'
        )}
        style={{ ...resolveSectionStyle({ ...resolved, layout }), ...responsiveSection.style }}
      >
        {resolvedAnchorId && isSelected ? (
          <span className="pointer-events-none absolute -top-5 left-0 z-10 rounded bg-neutral-900/90 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white select-none">
            #{resolvedAnchorId}
          </span>
        ) : null}

        {resolved.hiddenOnSite ? (
          <span className="pointer-events-none absolute top-2 right-2 z-40 inline-flex items-center gap-1.5 rounded bg-amber-100/95 px-2 py-1 text-[11px] font-semibold text-amber-800 select-none">
            <EyeOff aria-hidden="true" className="h-3.5 w-3.5" />
            Hidden on preview and site
          </span>
        ) : null}

        <BackgroundLayers {...props} />
        <div className={SECTION_INNER_CLASS}>
          {contentWidthClass ? (
            <div className={contentWidthClass}>
              <EditorSlotBox
                puck={puck}
                zone="items"
                isEditing={puck.isEditing}
                className={sectionSlotClass(resolved.contentAlign)}
              />
            </div>
          ) : (
            <EditorSlotBox
              puck={puck}
              zone="items"
              isEditing={puck.isEditing}
              className={sectionSlotClass(resolved.contentAlign)}
            />
          )}
        </div>
      </section>

      <FloatingBlockToolbar
        anchorRef={rootRef}
        open={isToolbarOpen}
        onClose={closeToolbar}
        ariaLabel={`${toolbarLabel} settings`}
        label={toolbarLabel}
        componentId={id}
        extraActions={
          <SectionVisibilityToggle
            hidden={resolved.hiddenOnSite}
            label={toolbarLabel}
            onToggle={() => {
              updateProps({ hiddenOnSite: !resolved.hiddenOnSite });
            }}
          />
        }
      >
        <SectionBlockToolbar
          componentId={id}
          anchorId={resolved.anchorId}
          background={resolved.background}
          backgroundColor={resolved.backgroundColor}
          contentAlign={resolved.contentAlign}
          // A Navbar is a landmark only, so it never offers an anchor.
          showAnchor={toolbarLabel !== 'Navbar'}
          onChange={(patch) => {
            updateProps(patch);
          }}
        />
      </FloatingBlockToolbar>
    </>
  );
}

/**
 * Section block: a band with an optional anchor id, background, border, radius
 * and a minimum height. Published output is a plain `<section>`; the editor adds
 * the floating toolbar and an anchor chip. Width comes from the block wrapper,
 * so a section can be narrowed to a centred band or hug its content.
 */
export function SectionBlock({ puck, id, items, ...props }: SectionBlockComponentProps) {
  if (!puck.isEditing) {
    return <SectionBlockPublic {...props} items={items} />;
  }

  return <SectionBlockEditor id={id} puck={puck} {...props} />;
}
