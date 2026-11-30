import { CalendarDays, MapPin } from 'lucide-react';
import type { EditorTemplate } from '@/features/editor/api/template-api';

export function TemplateCard({
  template,
  compact = false,
}: {
  template: EditorTemplate;
  compact?: boolean;
}) {
  const colors = template.themeStyles.vars;
  const paperColor = colors['--color-paper'] ?? '#f7f6f2';
  const accentColor = colors['--color-accent'] ?? '#1b633e';
  const lineColor = colors['--color-line'] ?? '#dcd9d1';
  const highlights = compact ? template.highlights.slice(0, 2) : template.highlights;

  return (
    <article
      className="flex h-full flex-col overflow-hidden rounded-xl border bg-white shadow-xs transition hover:shadow-sm"
      style={{ borderColor: lineColor }}
    >
      <div className="p-5 sm:p-6" style={{ backgroundColor: paperColor }}>
        <span
          className="inline-flex rounded-sm px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white"
          style={{ backgroundColor: accentColor }}
        >
          {template.badge}
        </span>
        <h2 className="mt-4 font-serif text-xl font-medium text-slate-900">{template.name}</h2>
        <p className="mt-1 text-sm font-medium text-slate-700">{template.subtitle}</p>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">{template.description}</p>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" style={{ color: accentColor }} />
            {template.location}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" style={{ color: accentColor }} />
            Est. {template.established}
          </span>
        </div>
      </div>

      <div className="flex-1 border-t p-5 sm:p-6" style={{ borderColor: lineColor }}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-700">
            Template highlights
          </h3>
          <span className="shrink-0 text-[11px] text-slate-500">
            {String(template.puckData.content.length)} sections
          </span>
        </div>
        <ul
          className={`grid gap-2 text-xs leading-relaxed text-slate-600 ${compact ? '' : 'sm:grid-cols-2'}`}
        >
          {highlights.map((highlight) => (
            <li key={highlight} className="flex items-start gap-2">
              <span
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: accentColor }}
              />
              <span>{highlight}</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
