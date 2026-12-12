import type { SaveStatus } from '@/features/editor/components/EditorHeaderActions';

export interface PreviewDocumentLike {
  open?: () => void;
  write: (html: string) => void;
  close?: () => void;
}

export interface PreviewWindowLike {
  opener: unknown;
  document?: PreviewDocumentLike | null;
  location: { href: string };
  close: () => void;
}

export type OpenPreviewWindowFn = (
  url: string,
  target: string,
  features?: string
) => PreviewWindowLike | null;

export interface LaunchPreviewOptions {
  previewHref: string;
  saveStatus: SaveStatus;
  save: () => Promise<boolean>;
  openWindow?: OpenPreviewWindowFn;
}

export type LaunchPreviewResult = 'opened-direct' | 'saved-and-navigated' | 'save-failed';

export const PREVIEW_LOADING_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Preparing preview...</title>
    <style>
      * {
        box-sizing: border-box;
      }
      html,
      body {
        height: 100%;
        margin: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background-color: #fafafa;
        color: #171717;
      }
      .container {
        min-height: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 14px;
        padding: 24px;
        text-align: center;
      }
      .spinner {
        width: 28px;
        height: 28px;
        border: 2.5px solid #e5e5e5;
        border-top-color: #171717;
        border-radius: 9999px;
        animation: spin 0.75s linear infinite;
      }
      .title {
        margin: 0;
        font-size: 15px;
        font-weight: 600;
        letter-spacing: -0.01em;
      }
      .subtitle {
        margin: 0;
        font-size: 13px;
        color: #737373;
      }
      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
    </style>
  </head>
  <body>
    <main class="container" role="status" aria-live="polite">
      <div class="spinner" aria-hidden="true"></div>
      <p class="title">Preparing preview...</p>
      <p class="subtitle">Saving your latest changes...</p>
    </main>
  </body>
</html>
`;

function defaultOpenWindow(
  url: string,
  target: string,
  features?: string
): PreviewWindowLike | null {
  return typeof window !== 'undefined' ? window.open(url, target, features) : null;
}

export function writePreviewLoadingShell(previewWindow: PreviewWindowLike): void {
  const doc = previewWindow.document;
  if (!doc) {
    return;
  }

  try {
    doc.open?.();
    doc.write(PREVIEW_LOADING_HTML);
    doc.close?.();
  } catch {
    // Ignore cross-origin or restricted document write errors; navigation still proceeds.
  }
}

export async function launchPreview({
  previewHref,
  saveStatus,
  save,
  openWindow = defaultOpenWindow,
}: LaunchPreviewOptions): Promise<LaunchPreviewResult> {
  if (saveStatus === 'saved') {
    openWindow(previewHref, '_blank', 'noopener,noreferrer');
    return 'opened-direct';
  }

  const previewWindow = openWindow('', '_blank');
  if (previewWindow) {
    previewWindow.opener = null;
    writePreviewLoadingShell(previewWindow);
  }

  const saved = await save();
  if (saved) {
    if (previewWindow) {
      previewWindow.location.href = previewHref;
    } else {
      openWindow(previewHref, '_blank', 'noopener,noreferrer');
    }
    return 'saved-and-navigated';
  }

  previewWindow?.close();
  return 'save-failed';
}
