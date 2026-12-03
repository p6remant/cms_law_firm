import { FlexRender } from '@tanstack/react-table';
import { ChevronLeft, ChevronRight, Mail, Search, X } from 'lucide-react';
import {
  InquiryActionsCell,
  InquiryContactCell,
  InquiryStatusCell,
} from '@/features/inquiries/components/InquiryCells';
import type {
  InquiryRepliedFilter,
  InquirySortOrder,
  UseInquiriesTableReturn,
} from '@/features/inquiries/hooks/useInquiriesTable';

export interface InquiriesTableProps {
  table: UseInquiriesTableReturn['table'];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  pageSizeOptions: ReadonlyArray<number>;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onClearSearch: () => void;
  sortOrder: InquirySortOrder;
  onSortOrderChange: (order: InquirySortOrder) => void;
  repliedFilter: InquiryRepliedFilter;
  onRepliedFilterChange: (filter: InquiryRepliedFilter) => void;
  onPageSizeChange: (pageSize: number) => void;
  onPreviousPage: () => void;
  onNextPage: () => void;
  canPreviousPage: boolean;
  canNextPage: boolean;
  range: { start: number; end: number };
  isLoading: boolean;
  error: string | null;
  updatingInquiryIds: ReadonlySet<number>;
  onToggleReplied: (id: number, nextReplied: boolean) => void;
  onRetry: () => void;
}

const DEFAULT_CELL_CLASS = 'px-4 py-3.5 align-top text-slate-600';

const CELL_CLASS_BY_COLUMN: Record<string, string> = {
  name: 'px-4 py-3.5 align-top font-medium whitespace-nowrap text-slate-900',
  contact: 'px-4 py-3.5 align-top whitespace-nowrap text-slate-600',
  message: 'max-w-md px-4 py-3.5 align-top whitespace-pre-wrap break-words text-slate-600',
  created_at: 'px-4 py-3.5 align-top whitespace-nowrap text-slate-500',
  status: 'px-4 py-3.5 align-top whitespace-nowrap',
  actions: 'px-4 py-3.5 align-top whitespace-nowrap',
};

const SKELETON_ROWS = [0, 1, 2, 3, 4] as const;

/**
 * Purely presentational inquiries table rendering search, page-size controls,
 * loading/empty/error states, TanStack Table headers/rows, and pagination.
 */
export function InquiriesTable({
  table,
  total,
  page,
  pageSize,
  pageCount,
  pageSizeOptions,
  searchQuery,
  onSearchChange,
  onClearSearch,
  sortOrder,
  onSortOrderChange,
  repliedFilter,
  onRepliedFilterChange,
  onPageSizeChange,
  onPreviousPage,
  onNextPage,
  canPreviousPage,
  canNextPage,
  range,
  isLoading,
  error,
  updatingInquiryIds,
  onToggleReplied,
  onRetry,
}: InquiriesTableProps) {
  const rows = table.getRowModel().rows;
  const headerGroups = table.getHeaderGroups();
  const hasSearchQuery = searchQuery.trim().length > 0;
  const displayPageCount = Math.max(1, pageCount);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => {
              onSearchChange(event.target.value);
            }}
            placeholder="Search inquiries by name, email, or message..."
            aria-label="Search inquiries"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-9 pl-9 text-sm text-slate-900 transition placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
          <label className="flex items-center gap-2 text-xs text-slate-500">
            <span>Status</span>
            <select
              aria-label="Filter by reply status"
              value={repliedFilter}
              disabled={isLoading}
              onChange={(event) => {
                const value = event.target.value;
                onRepliedFilterChange(
                  value === 'replied' ? 'replied' : value === 'pending' ? 'pending' : 'all'
                );
              }}
              className="h-9 cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition focus:border-slate-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="all">All</option>
              <option value="replied">Replied</option>
              <option value="pending">Pending</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-500">
            <span>Sort</span>
            <select
              aria-label="Sort by date"
              value={sortOrder}
              disabled={isLoading}
              onChange={(event) => {
                onSortOrderChange(event.target.value === 'oldest' ? 'oldest' : 'latest');
              }}
              className="h-9 cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition focus:border-slate-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="latest">Latest</option>
              <option value="oldest">Oldest</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-500">
            <span>Rows per page</span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              disabled={isLoading}
              onChange={(event) => {
                onPageSizeChange(Number(event.target.value));
              }}
              className="h-9 cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition focus:border-slate-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {error && (
        <div className="flex flex-col items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <p>{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="cursor-pointer font-medium underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {(!error || rows.length > 0) && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="min-h-[360px] max-h-[560px] overflow-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="sticky top-0 z-10 bg-slate-50 shadow-[0_1px_0_0_rgb(226,232,240)]">
                {headerGroups.map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th
                        key={header.id}
                        scope="col"
                        className="bg-slate-50 px-4 py-3 text-xs font-semibold tracking-wide text-slate-600 capitalize"
                      >
                        {header.isPlaceholder ? null : <FlexRender header={header} />}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {isLoading ? (
                  SKELETON_ROWS.map((item) => (
                    <tr key={item} aria-label="Loading inquiries" className="animate-pulse">
                      <td className="px-4 py-4">
                        <div className="h-4 w-28 rounded bg-slate-200" />
                      </td>
                      <td className="px-4 py-4">
                        <div className="space-y-1.5">
                          <div className="h-4 w-44 rounded bg-slate-100" />
                          <div className="h-3 w-28 rounded bg-slate-100" />
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="h-4 w-64 rounded bg-slate-100" />
                      </td>
                      <td className="px-4 py-4">
                        <div className="h-4 w-24 rounded bg-slate-200" />
                      </td>
                      <td className="px-4 py-4">
                        <div className="h-5 w-20 rounded-full bg-slate-100" />
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex gap-1.5">
                          <div className="h-8 w-8 rounded-lg bg-slate-100" />
                          <div className="h-8 w-8 rounded-lg bg-slate-100" />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={Math.max(1, headerGroups[0]?.headers.length ?? 6)}
                      className="px-6 py-12"
                    >
                      <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
                        {hasSearchQuery ? (
                          <>
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                              <Search className="h-5 w-5" />
                            </div>
                            <h2 className="mt-4 text-sm font-semibold text-slate-900">
                              No matching inquiries
                            </h2>
                            <p className="mt-1 text-xs leading-relaxed text-slate-500">
                              No inquiries on this page match your current search.
                            </p>
                            <button
                              type="button"
                              onClick={onClearSearch}
                              className="mt-4 cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                            >
                              Clear search
                            </button>
                          </>
                        ) : (
                          <>
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                              <Mail className="h-5 w-5" />
                            </div>
                            <h2 className="mt-4 text-sm font-semibold text-slate-900">
                              No inquiries yet
                            </h2>
                            <p className="mt-1 text-xs leading-relaxed text-slate-500">
                              Contact form submissions will appear here.
                            </p>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-slate-50/70">
                      {row.getAllCells().map((cell) => (
                        <td
                          key={cell.id}
                          className={CELL_CLASS_BY_COLUMN[cell.column.id] ?? DEFAULT_CELL_CLASS}
                        >
                          {cell.column.id === 'contact' ? (
                            <InquiryContactCell
                              email={row.original.email}
                              phone={row.original.phone}
                            />
                          ) : cell.column.id === 'status' ? (
                            <InquiryStatusCell
                              name={row.original.name}
                              replied={row.original.replied}
                              isUpdating={updatingInquiryIds.has(row.original.id)}
                              onToggle={(nextReplied) => {
                                onToggleReplied(row.original.id, nextReplied);
                              }}
                            />
                          ) : cell.column.id === 'actions' ? (
                            <InquiryActionsCell
                              name={row.original.name}
                              email={row.original.email}
                              phone={row.original.phone}
                            />
                          ) : (
                            <FlexRender cell={cell} />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              {total === 0
                ? '0 results'
                : `Showing ${String(range.start)}–${String(range.end)} of ${String(total)}`}
            </p>

            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span className="text-xs text-slate-500">
                Page {page} of {displayPageCount}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canPreviousPage || isLoading}
                  onClick={onPreviousPage}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={!canNextPage || isLoading}
                  onClick={onNextPage}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
