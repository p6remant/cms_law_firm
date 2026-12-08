import { lazy } from 'react';

export const MapRenderer = lazy(() => import('@/features/editor/content-blocks/map/MapRenderer'));
export const VideoRenderer = lazy(
  () => import('@/features/editor/content-blocks/video/VideoRenderer')
);
export const TeamsRenderer = lazy(
  () => import('@/features/editor/content-blocks/teams/TeamsRenderer')
);
export const GalleryRenderer = lazy(
  () => import('@/features/editor/content-blocks/gallery/GalleryRenderer')
);
export const HeroSliderRenderer = lazy(
  () => import('@/features/editor/components/blocks/HeroSliderBlock')
);
export const ClientPartnerRenderer = lazy(
  () => import('@/features/editor/components/blocks/ClientPartnerBlock')
);
export const LazyTemplateNodeView = lazy(
  () => import('@/features/editor/components/TemplateNodeRenderer')
);

export function SectionFallback({
  label,
  minHeight = 'min-h-[220px]',
}: {
  label: string;
  minHeight?: string;
}) {
  return (
    <div
      aria-live="polite"
      className={`flex w-full items-center justify-center bg-slate-50/70 text-xs text-slate-400 ${minHeight}`}
    >
      {label}
    </div>
  );
}
