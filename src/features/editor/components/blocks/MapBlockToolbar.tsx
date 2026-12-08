import { useState } from 'react';
import { Minus, MapPin, Plus, X } from 'lucide-react';
import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_BUTTON_CLASS,
  FLOATING_TOOLBAR_DIVIDER_CLASS,
  FLOATING_TOOLBAR_FIELD_CLASS,
  FLOATING_TOOLBAR_LABEL_CLASS,
  FLOATING_TOOLBAR_SUBMIT_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import { MAP_ASPECT_RATIO_OPTIONS } from '@/features/editor/config/field-options';
import type { MapAspectRatio, MapLocationMode } from '@/features/editor/types';
import { clampZoom, resolveMapEmbedUrl } from '@/features/editor/utils/map-location';
import { cn } from '@/lib/utils';

export type MapBlockToolbarPatch = {
  locationMode?: MapLocationMode;
  latitude?: number | string;
  longitude?: number | string;
  googleMapsUrl?: string;
  zoom?: number;
  aspectRatio?: MapAspectRatio;
};

export type MapBlockToolbarProps = {
  locationMode: MapLocationMode;
  latitude: number | string;
  longitude: number | string;
  googleMapsUrl?: string;
  zoom: number;
  aspectRatio: MapAspectRatio;
  /** Controlled by the block so selection does not auto-open the location panel. */
  isLocationOpen: boolean;
  onLocationOpenChange: (open: boolean) => void;
  onChange: (patch: MapBlockToolbarPatch) => void;
};

/**
 * Editor toolbar for the Map block: location entry (link or coordinates),
 * zoom level, and aspect ratio. Everything else about the map is the embed.
 */
export function MapBlockToolbar({
  locationMode,
  latitude,
  longitude,
  googleMapsUrl,
  zoom,
  aspectRatio,
  isLocationOpen,
  onLocationOpenChange,
  onChange,
}: MapBlockToolbarProps) {
  const [draftMode, setDraftMode] = useState<MapLocationMode>(locationMode);
  const [draftLatitude, setDraftLatitude] = useState(String(latitude));
  const [draftLongitude, setDraftLongitude] = useState(String(longitude));
  const [draftUrl, setDraftUrl] = useState(googleMapsUrl ?? '');

  const resolvedZoom = clampZoom(zoom);

  const openLocationPanel = () => {
    setDraftMode(locationMode);
    setDraftLatitude(String(latitude));
    setDraftLongitude(String(longitude));
    setDraftUrl(googleMapsUrl ?? '');
    onLocationOpenChange(!isLocationOpen);
  };

  const draftValidation = resolveMapEmbedUrl({
    locationMode: draftMode,
    latitude: draftLatitude,
    longitude: draftLongitude,
    googleMapsUrl: draftUrl,
    zoom: resolvedZoom,
  });

  const hasDraftInput =
    draftMode === 'link'
      ? draftUrl.trim().length > 0
      : draftLatitude.trim().length > 0 && draftLongitude.trim().length > 0;
  const draftHelperText = draftValidation.isValid
    ? null
    : hasDraftInput
      ? draftValidation.errorMessage
      : 'Enter a location to enable Apply.';

  const applyLocation = () => {
    onChange({
      locationMode: draftMode,
      latitude: draftLatitude.trim(),
      longitude: draftLongitude.trim(),
      googleMapsUrl: draftUrl.trim(),
    });
    onLocationOpenChange(false);
  };

  const stepZoom = (direction: 1 | -1) => {
    onChange({ zoom: clampZoom(resolvedZoom + direction) });
  };

  return (
    <>
      <div className="relative">
        <button
          type="button"
          aria-label="Map location"
          aria-expanded={isLocationOpen}
          onClick={openLocationPanel}
          className={cn(
            FLOATING_TOOLBAR_BUTTON_CLASS,
            isLocationOpen && FLOATING_TOOLBAR_ACTIVE_CLASS
          )}
        >
          <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
          Location
        </button>

        {isLocationOpen && (
          <div
            role="dialog"
            aria-label="Map location"
            className="absolute top-9 left-0 z-50 w-[320px] rounded-md border border-neutral-700 bg-neutral-900 p-3 shadow-xl group-data-[placement=below]:top-auto group-data-[placement=below]:bottom-9"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-neutral-100">Map location</h3>
              <button
                type="button"
                aria-label="Close location editor"
                onClick={() => {
                  onLocationOpenChange(false);
                }}
                className="inline-flex h-6 w-6 items-center justify-center rounded text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-100"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            <div
              role="group"
              aria-label="Location source"
              className="mt-3 flex rounded border border-neutral-700 p-0.5"
            >
              {(
                [
                  { label: 'Google Maps link', value: 'link' },
                  { label: 'Coordinates', value: 'coordinates' },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={draftMode === option.value}
                  onClick={() => {
                    setDraftMode(option.value);
                  }}
                  className={cn(
                    'flex-1 rounded px-2 py-1.5 text-xs font-medium transition',
                    draftMode === option.value
                      ? 'bg-neutral-700 text-white'
                      : 'text-neutral-300 hover:bg-neutral-800'
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {draftMode === 'coordinates' ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <label className="block">
                  <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Latitude</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={-90}
                    max={90}
                    step={0.0001}
                    value={draftLatitude}
                    onChange={(event) => {
                      setDraftLatitude(event.target.value);
                    }}
                    className={cn('mt-1.5 w-full', FLOATING_TOOLBAR_FIELD_CLASS)}
                  />
                </label>
                <label className="block">
                  <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Longitude</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={-180}
                    max={180}
                    step={0.0001}
                    value={draftLongitude}
                    onChange={(event) => {
                      setDraftLongitude(event.target.value);
                    }}
                    className={cn('mt-1.5 w-full', FLOATING_TOOLBAR_FIELD_CLASS)}
                  />
                </label>
              </div>
            ) : (
              <label className="mt-3 block">
                <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Google Maps link or embed</span>
                <textarea
                  rows={3}
                  value={draftUrl}
                  onChange={(event) => {
                    setDraftUrl(event.target.value);
                  }}
                  placeholder="https://maps.google.com/... or paste the embed iframe"
                  className={cn(
                    'mt-1.5 w-full resize-none py-1.5',
                    FLOATING_TOOLBAR_FIELD_CLASS,
                    'h-auto'
                  )}
                />
              </label>
            )}

            {draftHelperText ? (
              <p
                className={cn(
                  'mt-2 text-[11px] leading-relaxed',
                  hasDraftInput ? 'text-amber-300' : 'text-neutral-400'
                )}
              >
                {draftHelperText}
              </p>
            ) : null}

            <div className="mt-3 flex items-center justify-end">
              <button
                type="button"
                disabled={!draftValidation.isValid}
                onClick={applyLocation}
                className={FLOATING_TOOLBAR_SUBMIT_CLASS}
              >
                Apply
              </button>
            </div>
          </div>
        )}
      </div>

      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <div className="flex items-center gap-0.5" role="group" aria-label="Zoom level">
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => {
            stepZoom(-1);
          }}
          disabled={resolvedZoom <= 1}
          className={cn(FLOATING_TOOLBAR_BUTTON_CLASS, 'w-7 justify-center px-0')}
        >
          <Minus aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-6 text-center text-xs tabular-nums text-neutral-200">
          {resolvedZoom}
        </span>
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => {
            stepZoom(1);
          }}
          disabled={resolvedZoom >= 20}
          className={cn(FLOATING_TOOLBAR_BUTTON_CLASS, 'w-7 justify-center px-0')}
        >
          <Plus aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      </div>

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Aspect</span>
        <select
          aria-label="Aspect ratio"
          value={aspectRatio}
          onChange={(event) => {
            onChange({ aspectRatio: event.target.value as MapAspectRatio });
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          {MAP_ASPECT_RATIO_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
