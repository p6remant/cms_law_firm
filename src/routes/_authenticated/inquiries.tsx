import { useCallback } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { DashboardShell } from '@/app/components/layout/DashboardShell';
import { PageContainer } from '@/app/components/layout/PageContainer';
import { InquiriesTable } from '@/features/inquiries/components/InquiriesTable';
import {
  DEFAULT_INQUIRIES_PAGE_SIZE,
  useInquiriesTable,
  type InquiryUrlSearchState,
} from '@/features/inquiries/hooks/useInquiriesTable';
import type { InquiryOrder } from '@/features/inquiries/types';

function parsePositiveInt(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isInteger(num) && num >= 1 ? num : undefined;
}

function parseOrder(value: unknown): InquiryOrder | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  const num = typeof value === 'number' ? value : Number(value);
  return num === 1 ? 1 : num === -1 ? -1 : undefined;
}

function parseOptionalBoolean(value: unknown): boolean | undefined {
  if (value === true || value === 'true') {
    return true;
  }
  if (value === false || value === 'false') {
    return false;
  }
  return undefined;
}

function InquiriesPage() {
  const urlSearch = Route.useSearch();
  const navigate = Route.useNavigate();

  const handleUrlStateChange = useCallback(
    (nextState: InquiryUrlSearchState) => {
      void navigate({
        search: () => nextState,
        replace: true,
      });
    },
    [navigate]
  );

  const inquiriesTable = useInquiriesTable({
    initialPage: urlSearch.page ?? 1,
    initialPageSize: urlSearch.page_size ?? DEFAULT_INQUIRIES_PAGE_SIZE,
    initialOrderBy: urlSearch.order_by ?? -1,
    initialSearch: urlSearch.search,
    initialReplied: urlSearch.replied,
    onUrlStateChange: handleUrlStateChange,
  });

  return (
    <DashboardShell activeSection="inquiries">
      <PageContainer>
        <section>
          <div className="mb-7">
            <h1 className="text-xl font-semibold text-slate-900">Inquiries</h1>
            <p className="mt-1 text-sm text-slate-500">
              Review contact form submissions from your website visitors.
            </p>
          </div>

          <InquiriesTable
            table={inquiriesTable.table}
            total={inquiriesTable.total}
            page={inquiriesTable.page}
            pageSize={inquiriesTable.pageSize}
            pageCount={inquiriesTable.pageCount}
            pageSizeOptions={inquiriesTable.pageSizeOptions}
            searchQuery={inquiriesTable.searchQuery}
            onSearchChange={inquiriesTable.setSearchQuery}
            onClearSearch={inquiriesTable.clearSearch}
            sortOrder={inquiriesTable.sortOrder}
            onSortOrderChange={inquiriesTable.setSortOrder}
            repliedFilter={inquiriesTable.repliedFilter}
            onRepliedFilterChange={inquiriesTable.setRepliedFilter}
            onPageSizeChange={inquiriesTable.setPageSize}
            onPreviousPage={inquiriesTable.previousPage}
            onNextPage={inquiriesTable.nextPage}
            canPreviousPage={inquiriesTable.canPreviousPage}
            canNextPage={inquiriesTable.canNextPage}
            range={inquiriesTable.range}
            isLoading={inquiriesTable.isLoading}
            error={inquiriesTable.error}
            updatingInquiryIds={inquiriesTable.updatingInquiryIds}
            onToggleReplied={(id, nextReplied) => {
              void inquiriesTable.toggleReplied(id, nextReplied);
            }}
            onRetry={() => {
              void inquiriesTable.refetch();
            }}
          />
        </section>
      </PageContainer>
    </DashboardShell>
  );
}

export const Route = createFileRoute('/_authenticated/inquiries')({
  validateSearch: (search: Record<string, unknown>): InquiryUrlSearchState => {
    const page = parsePositiveInt(search.page);
    const pageSize = parsePositiveInt(search.page_size);
    const orderBy = parseOrder(search.order_by);
    const trimmedSearch = typeof search.search === 'string' ? search.search.trim() : '';
    const replied = parseOptionalBoolean(search.replied);

    return {
      ...(page !== undefined ? { page } : {}),
      ...(pageSize !== undefined ? { page_size: pageSize } : {}),
      ...(orderBy !== undefined ? { order_by: orderBy } : {}),
      ...(trimmedSearch.length > 0 ? { search: trimmedSearch } : {}),
      ...(replied !== undefined ? { replied } : {}),
    };
  },
  component: InquiriesPage,
});
