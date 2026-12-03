import { createFileRoute } from '@tanstack/react-router';
import { DashboardShell } from '@/app/components/layout/DashboardShell';
import { PageContainer } from '@/app/components/layout/PageContainer';
import { InquiriesTable } from '@/features/inquiries/components/InquiriesTable';
import { useInquiriesTable } from '@/features/inquiries/hooks/useInquiriesTable';

function InquiriesPage() {
  const inquiriesTable = useInquiriesTable();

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
            onPageSizeChange={inquiriesTable.setPageSize}
            onPreviousPage={inquiriesTable.previousPage}
            onNextPage={inquiriesTable.nextPage}
            canPreviousPage={inquiriesTable.canPreviousPage}
            canNextPage={inquiriesTable.canNextPage}
            range={inquiriesTable.range}
            isLoading={inquiriesTable.isLoading}
            error={inquiriesTable.error}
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
  component: InquiriesPage,
});
