import { type ReactNode, useCallback, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import type { PuckContext } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { ButtonLabelEditor } from '@/features/editor/components/blocks/ButtonLabelEditor';
import {
  FLOATING_TOOLBAR_BUTTON_CLASS,
  FloatingBlockToolbar,
} from '@/features/editor/components/FloatingBlockToolbar';
import { useBlockClickSelection } from '@/features/editor/hooks/useBlockClickSelection';
import { useBlockDoubleClick } from '@/features/editor/hooks/useBlockDoubleClick';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type { LogoBlockProps } from '@/features/editor/types';
import { resolveMediaFileUrl, toDisplayMediaUrl } from '@/features/media/api/media-api';
import { useMediaPicker } from '@/features/media/hooks/useMediaPicker';
import type { WebsiteMediaItem } from '@/features/media/types';
import { cn } from '@/lib/utils';

type LogoBlockComponentProps = LogoBlockProps & {
  id: string;
  puck: PuckContext;
};

const MIN_LOGO_HEIGHT_PX = 8;
const MAX_LOGO_HEIGHT_PX = 96;

function resolveHeightPx(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 32;
  return Math.min(MAX_LOGO_HEIGHT_PX, Math.max(MIN_LOGO_HEIGHT_PX, Math.round(value)));
}

function logoTarget(target: string): '_blank' | undefined {
  return target === '_blank' ? '_blank' : undefined;
}

type LogoSurfaceProps = {
  text: string;
  textColor?: string;
  imageUrl: string;
  alt: string;
  href: string;
  target: string;
  heightPx: number;
  /** Replaces the plain text, used for inline editing. */
  textContent?: ReactNode;
};

/**
 * Shared logo markup: an image, a wordmark, or both, wrapped in a link when a
 * destination is set. The editor passes a contentEditable span so the wordmark
 * can be edited in place.
 */
function LogoSurface({
  text,
  textColor,
  imageUrl,
  alt,
  href,
  target,
  heightPx,
  textContent,
}: LogoSurfaceProps) {
  const height = resolveHeightPx(heightPx);
  const src = toDisplayMediaUrl(imageUrl);
  const resolvedTextColor = typeof textColor === 'string' ? textColor.trim() : '';

  const content = (
    <>
      {src ? (
        <img
          src={src}
          alt={alt}
          style={{ height: `${String(height)}px` }}
          className="w-auto max-w-full object-contain"
        />
      ) : null}
      {text || textContent ? (
        <span
          style={resolvedTextColor ? { color: resolvedTextColor } : undefined}
          className={cn('text-sm font-semibold', !resolvedTextColor && 'text-slate-900')}
        >
          {textContent ?? text}
        </span>
      ) : null}
    </>
  );

  const className = 'inline-flex min-w-0 items-center gap-2';
  const resolvedHref = href.trim();

  if (!resolvedHref) {
    return <span className={className}>{content}</span>;
  }

  return (
    <a
      href={resolvedHref}
      target={logoTarget(target)}
      rel={target === '_blank' ? 'noopener noreferrer' : undefined}
      className={cn(className, 'transition-opacity hover:opacity-80')}
    >
      {content}
    </a>
  );
}

function LogoBlockPublic(props: LogoBlockProps) {
  return (
    <BlockLayout layout={props.layout}>
      <LogoSurface
        text={props.text}
        textColor={props.textColor}
        imageUrl={props.imageUrl}
        alt={props.alt}
        href={props.href}
        target={props.target}
        heightPx={props.heightPx}
      />
    </BlockLayout>
  );
}

function LogoBlockEditor({
  id,
  text,
  textColor,
  imageUrl,
  alt,
  href,
  target,
  heightPx,
  layout,
}: Omit<LogoBlockComponentProps, 'puck'>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const updateProps = useBlockPropsUpdater(id);
  const openMediaPicker = useMediaPicker();
  const { isToolbarOpen, closeToolbar, openToolbar, selectBlock } = useSelectedBlockToolbar(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);
  const [isEditingText, setIsEditingText] = useState(false);

  const activate = useCallback(() => {
    selectBlock();
    openToolbar();
  }, [openToolbar, selectBlock]);

  useBlockClickSelection({ rootRef, onActivate: activate });
  useBlockDoubleClick(rootRef, () => {
    activate();
    setIsEditingText(true);
  });

  const handleSelectImage = useCallback(
    (item: WebsiteMediaItem) => {
      const resolvedUrl = resolveMediaFileUrl(item.file);
      if (!resolvedUrl) return;
      updateProps({ imageUrl: resolvedUrl, alt: alt.trim() || item.name });
    },
    [alt, updateProps]
  );

  const openPicker = useCallback(() => {
    activate();
    openMediaPicker({
      selectedUrl: imageUrl,
      onSelect: handleSelectImage,
    });
  }, [activate, handleSelectImage, imageUrl, openMediaPicker]);

  return (
    <BlockLayout layout={layout}>
      <div ref={rootRef} className="relative inline-flex min-w-0">
        <LogoSurface
          text={text}
          textColor={textColor}
          imageUrl={imageUrl}
          alt={alt}
          href={href}
          target={target}
          heightPx={heightPx}
          textContent={
            isEditingText ? (
              <ButtonLabelEditor
                value={text}
                fallback="Brand"
                ariaLabel="Logo text"
                onCommit={(next) => {
                  updateProps({ text: next || 'Brand' });
                  setIsEditingText(false);
                }}
                onCancel={() => {
                  setIsEditingText(false);
                }}
              />
            ) : undefined
          }
        />

        <FloatingBlockToolbar
          anchorRef={rootRef}
          open={isToolbarOpen}
          onClose={closeToolbar}
          ariaLabel="Logo settings"
          label="Logo"
          componentId={id}
          moveAxis="horizontal"
          onDuplicate={canDuplicate ? duplicateBlock : undefined}
          onDelete={canDelete ? deleteBlock : undefined}
        >
          <button type="button" onClick={openPicker} className={FLOATING_TOOLBAR_BUTTON_CLASS}>
            <ImagePlus aria-hidden="true" className="h-3.5 w-3.5" />
            Image
          </button>
        </FloatingBlockToolbar>
      </div>
    </BlockLayout>
  );
}

/**
 * Logo block: an image and/or wordmark that links to a page or anchor. It is a
 * primitive so a navbar can be assembled from a Section, a Column collection,
 * and real blocks instead of a single monolithic navbar component.
 */
export function LogoBlock({ puck, ...props }: LogoBlockComponentProps) {
  if (!puck.isEditing) {
    return <LogoBlockPublic {...props} />;
  }

  return <LogoBlockEditor {...props} />;
}
