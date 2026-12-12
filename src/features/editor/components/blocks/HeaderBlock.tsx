import { useState } from 'react';
import { Menu, Scale, X } from 'lucide-react';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import type { HeaderProps } from '@/features/editor/types';
import { toDisplayMediaUrl } from '@/features/media/api/media-api';

function getNavigationHref(label: string, href?: string): string {
  if (href) return href;

  const anchor = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `#${anchor}`;
}

export function HeaderBlock({
  brandName,
  logoUrl,
  navItems,
  ctaLabel,
  ctaHref,
  showCta,
  sticky,
  theme,
  layout,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isDark = theme === 'dark';
  const resolvedCtaHref = ctaHref?.trim() || '#contact';
  const logoSrc = toDisplayMediaUrl(logoUrl);
  // Saved/partial page data can omit array props; never crash the dashboard preview.
  const links = Array.isArray(navItems) ? navItems : [];

  return (
    <header
      className={`w-full border-b transition-colors ${sticky ? 'sticky top-0 z-40' : ''} ${
        isDark
          ? 'border-neutral-800 bg-neutral-950 text-white'
          : 'border-slate-200 bg-white text-slate-900'
      }`}
    >
      <BlockLayout layout={layout} className="cms-page-container">
        <div className="flex min-h-16 items-center justify-between gap-6">
          <div className="flex items-center gap-3.5">
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={brandName || 'Brand Logo'}
                className="h-10 w-10 object-cover"
              />
            ) : (
              <div
                className={`flex h-10 w-10 items-center justify-center ${
                  isDark ? 'bg-white text-neutral-950' : 'bg-slate-900 text-white'
                }`}
              >
                <Scale className="h-5 w-5" />
              </div>
            )}
            <span className="text-xl font-bold tracking-tight">{brandName || 'CMS Law'}</span>
          </div>

          <nav className="hidden items-center gap-8 md:flex">
            {links.map((item, idx) => (
              <a
                key={`${item.label}-${String(idx)}`}
                href={getNavigationHref(item.label, item.href)}
                className={`text-sm font-medium transition-colors ${
                  isDark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {showCta && ctaLabel && (
              <a
                href={resolvedCtaHref}
                className={`inline-flex items-center px-5 py-2.5 text-sm font-semibold transition-colors ${
                  isDark
                    ? 'bg-white text-neutral-950 hover:bg-slate-100'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {ctaLabel}
              </a>
            )}
          </div>

          <button
            type="button"
            aria-label="Toggle Menu"
            onClick={() => {
              setMobileMenuOpen((prev) => !prev);
            }}
            className={`inline-flex items-center justify-center p-2 md:hidden ${
              isDark
                ? 'text-slate-300 hover:bg-neutral-800 hover:text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div
            className={`mt-4 space-y-3 border-t pt-4 md:hidden ${
              isDark ? 'border-neutral-800' : 'border-slate-200'
            }`}
          >
            <nav className="flex flex-col space-y-1">
              {links.map((item, idx) => (
                <a
                  key={`mobile-${item.label}-${String(idx)}`}
                  href={getNavigationHref(item.label, item.href)}
                  className={`px-3 py-2 text-left text-sm font-medium ${
                    isDark
                      ? 'text-slate-300 hover:bg-neutral-900 hover:text-white'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </nav>
            {showCta && ctaLabel && (
              <div className="pt-2">
                <a
                  href={resolvedCtaHref}
                  className={`block w-full px-4 py-2.5 text-center text-sm font-semibold ${
                    isDark ? 'bg-white text-neutral-950' : 'bg-slate-900 text-white'
                  }`}
                >
                  {ctaLabel}
                </a>
              </div>
            )}
          </div>
        )}
      </BlockLayout>
    </header>
  );
}
