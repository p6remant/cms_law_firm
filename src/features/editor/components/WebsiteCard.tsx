import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { Link } from '@tanstack/react-router';
import { Render } from '@puckeditor/core/rsc';
import { Eye, Globe, Loader2, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { primeWebsiteCache } from '@/features/editor/api/website-api';
import { publicPuckConfig } from '@/features/editor/config/public-puck-config';
import { validatePageDocument } from '@/features/editor/content-schema';
import type { PuckPageData, Website } from '@/features/editor/types';
import { formatUpdatedDate, getWebsiteTitle } from '@/features/editor/utils/website-upsert';

export interface WebsiteCardProps {
  website: Website;
  deleting: boolean;
  publishing: boolean;
  renaming?: boolean;
  onPublish: () => void;
  onDelete: () => void;
  onRename?: (nextTitle: string) => Promise<boolean> | boolean;
}

const CARD_PREVIEW_METADATA: Record<string, unknown> = { isCardPreview: true };

function formatWebsiteStatus(status: string): string {
  const trimmed = status.trim();
  if (!trimmed) {
    return 'Draft';
  }
  return `${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1).toLowerCase()}`;
}

export function WebsiteCard({
  website,
  deleting,
  publishing,
  renaming = false,
  onPublish,
  onDelete,
  onRename,
}: WebsiteCardProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const menuId = useId();
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const firstMenuItemRef = useRef<HTMLButtonElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const title = getWebsiteTitle(website);
  const isBusy = deleting || publishing || renaming;
  const showMenu = isMenuOpen && !isBusy;
  const isPublished = website.status.trim().toUpperCase() === 'PUBLISHED';

  useEffect(() => {
    if (isEditingTitle) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [isEditingTitle]);

  const handleStartEditTitle = () => {
    if (!onRename || isBusy) {
      return;
    }
    setDraftTitle(title);
    setIsEditingTitle(true);
  };

  const handleCancelEditTitle = () => {
    setIsEditingTitle(false);
    setDraftTitle('');
  };

  const handleCommitEditTitle = async () => {
    if (!isEditingTitle || renaming) {
      return;
    }
    const trimmed = draftTitle.trim();
    if (!trimmed || trimmed === title || !onRename) {
      handleCancelEditTitle();
      return;
    }
    const saved = await onRename(trimmed);
    if (saved) {
      setIsEditingTitle(false);
    }
  };

  useEffect(() => {
    if (!showMenu) {
      return;
    }

    firstMenuItemRef.current?.focus();

    const handleMouseDown = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        event.target instanceof Node &&
        !menuContainerRef.current.contains(event.target)
      ) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsMenuOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showMenu]);

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not([disabled])')
    );
    if (items.length === 0) {
      return;
    }

    const currentIndex = items.findIndex((item) => item === document.activeElement);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % items.length;
      items[nextIndex]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prevIndex = currentIndex <= 0 ? items.length - 1 : (currentIndex - 1) % items.length;
      items[prevIndex]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === 'Tab') {
      setIsMenuOpen(false);
    }
  };

  const data = useMemo(() => validatePageDocument(website.content).data, [website.content]);
  const previewData = useMemo<PuckPageData>(
    () => ({
      ...data,
      content: data.content.slice(0, 3),
    }),
    [data]
  );
  const rootThemeVars = data.root.props?.themeVars;
  const rootThemeStyle =
    rootThemeVars && typeof rootThemeVars === 'object' && !Array.isArray(rootThemeVars)
      ? (rootThemeVars as CSSProperties)
      : undefined;

  return (
    <article className="group relative isolate aspect-[4/5] w-full max-w-[380px] justify-self-center overflow-hidden rounded-lg border border-slate-300 bg-slate-950 sm:max-w-none sm:justify-self-stretch">
      <div
        aria-hidden="true"
        style={rootThemeStyle}
        className="pointer-events-none absolute inset-0 overflow-hidden bg-white has-[[data-template-node]]:bg-paper has-[[data-template-node]]:text-ink"
      >
        <div className="origin-top-left" style={{ width: '278%', transform: 'scale(0.36)' }}>
          <Render config={publicPuckConfig} data={previewData} metadata={CARD_PREVIEW_METADATA} />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(0, 0, 0, 0) 32%, rgba(0, 0, 0, 0.45) 52%, rgba(0, 0, 0, 0.85) 76%, rgba(0, 0, 0, 0.96) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] backdrop-blur-[3px]"
        style={{
          maskImage: 'linear-gradient(to bottom, transparent 0%, black 35%)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 35%)',
        }}
      />

      <div ref={menuContainerRef} className="absolute right-3 top-3 z-20">
        <button
          ref={triggerRef}
          type="button"
          aria-label={`Actions for ${title}`}
          aria-haspopup="menu"
          aria-expanded={showMenu}
          aria-controls={showMenu ? menuId : undefined}
          disabled={isBusy}
          onClick={() => {
            setIsMenuOpen((prev) => !prev);
          }}
          className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-white/30 bg-slate-950/45 text-white backdrop-blur-sm transition-all hover:bg-slate-950/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-50 ${
            showMenu || isBusy
              ? 'opacity-100'
              : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
          }`}
        >
          {isBusy ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <MoreVertical className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {showMenu && (
          <div
            id={menuId}
            role="menu"
            aria-label={`Website actions for ${title}`}
            onKeyDown={handleMenuKeyDown}
            className="absolute right-0 top-full z-30 mt-1.5 w-40 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
          >
            <button
              ref={firstMenuItemRef}
              type="button"
              role="menuitem"
              disabled={isBusy}
              onClick={() => {
                setIsMenuOpen(false);
                onPublish();
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:bg-slate-100 focus:text-slate-900 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Globe className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
              <span>Publish</span>
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={isPublished}
              title={
                isPublished
                  ? 'Published websites cannot be deleted. Move to Draft first.'
                  : undefined
              }
              onClick={() => {
                if (isPublished) {
                  return;
                }
                setIsMenuOpen(false);
                onDelete();
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-red-600 transition-colors hover:bg-red-50 focus:bg-red-50 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 p-5 text-white sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {isEditingTitle ? (
              <div className="flex items-center gap-1.5">
                <input
                  ref={titleInputRef}
                  type="text"
                  value={draftTitle}
                  disabled={renaming}
                  aria-label="Website title"
                  onChange={(event) => {
                    setDraftTitle(event.target.value);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      void handleCommitEditTitle();
                    } else if (event.key === 'Escape') {
                      event.preventDefault();
                      handleCancelEditTitle();
                    }
                  }}
                  onBlur={() => {
                    void handleCommitEditTitle();
                  }}
                  className="w-full min-w-0 border-0 border-b border-dotted border-white/70 bg-transparent p-0 font-serif text-2xl font-medium text-white outline-none placeholder:text-white/50 disabled:opacity-60 sm:text-3xl"
                />
                {renaming && (
                  <Loader2
                    className="h-3.5 w-3.5 shrink-0 animate-spin text-white/80"
                    aria-hidden="true"
                  />
                )}
              </div>
            ) : onRename ? (
              <button
                type="button"
                onClick={handleStartEditTitle}
                disabled={isBusy}
                title="Click to rename website"
                className="group/title flex max-w-full cursor-pointer items-center gap-1.5 border-0 border-b border-dotted border-transparent bg-transparent p-0 text-left transition-colors hover:border-white/70 focus-visible:border-white/70 focus-visible:outline-none disabled:cursor-default"
              >
                <h2 className="truncate font-serif text-2xl font-medium sm:text-3xl">{title}</h2>
                <Pencil
                  className="h-3.5 w-3.5 shrink-0 text-white/75 opacity-0 transition-opacity group-hover/title:opacity-100 group-focus-visible/title:opacity-100"
                  aria-hidden="true"
                />
              </button>
            ) : (
              <h2 className="truncate font-serif text-2xl font-medium sm:text-3xl">{title}</h2>
            )}
            <p
              className="mt-1 text-xs text-white/80 sm:text-sm"
              title={new Date(website.updated_at).toLocaleString()}
            >
              Updated {formatUpdatedDate(website.updated_at)}
            </p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
              isPublished
                ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-100'
                : 'border-white/25 bg-black/20 text-white'
            }`}
          >
            {isPublished && (
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            )}
            {formatWebsiteStatus(website.status)}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2.5">
          <Link
            to="/preview/$id"
            params={{ id: website.id }}
            target="_blank"
            preload="intent"
            onMouseEnter={() => {
              primeWebsiteCache(website);
            }}
            onClick={() => {
              primeWebsiteCache(website);
            }}
            aria-label={`Preview ${title}`}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-white/30 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/editor/$id"
            params={{ id: website.id }}
            preload="intent"
            onMouseEnter={() => {
              primeWebsiteCache(website);
            }}
            onFocus={() => {
              primeWebsiteCache(website);
            }}
            onClick={() => {
              primeWebsiteCache(website);
            }}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-100"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit website
          </Link>
        </div>
      </div>
    </article>
  );
}
