import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  filterFn_includesString,
  functionalUpdate,
  globalFilteringFeature,
  rowPaginationFeature,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import type { PaginationState, ReactTable, Updater } from '@tanstack/react-table';
import { listInquiries } from '../api/inquiries-api.ts';
import type { Inquiry, InquiryListQueryParams } from '../types.ts';

export const DEFAULT_INQUIRIES_PAGE_SIZE = 10;
export const INQUIRIES_PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export type InquiryItem = Inquiry;
export type InquirySortOrder = 'latest' | 'oldest';

export interface InquiryRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  message: string;
  createdAt: string;
  formattedDate: string;
}

export interface UseInquiriesTableOptions {
  initialPageSize?: number;
}

export interface UseInquiriesTableReturn {
  table: ReactTable<typeof inquiriesTableFeatures, InquiryRow>;
  rows: InquiryRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  pageSizeOptions: ReadonlyArray<number>;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  clearSearch: () => void;
  sortOrder: InquirySortOrder;
  setSortOrder: (order: InquirySortOrder) => void;
  setPageIndex: (pageIndex: number) => void;
  setPageSize: (pageSize: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  canPreviousPage: boolean;
  canNextPage: boolean;
  hasNextCursor: boolean;
  hasPreviousCursor: boolean;
  range: { start: number; end: number };
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Formats an ISO timestamp into a concise readable date, falling back safely
 * if the backend provides an empty or unparseable timestamp string.
 */
export function formatInquiryDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate.trim() || '—';
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Maps a raw API inquiry payload into a flattened table row model.
 */
export function mapInquiryToRow(inquiry: Inquiry): InquiryRow {
  return {
    id: inquiry.id,
    name: inquiry.data.name,
    email: inquiry.data.email,
    phone: typeof inquiry.data.phone === 'string' ? inquiry.data.phone.trim() : '',
    message: inquiry.data.message,
    createdAt: inquiry.created_at,
    formattedDate: formatInquiryDate(inquiry.created_at),
  };
}

/**
 * Maps an array of API inquiries into table row models.
 */
export function mapInquiriesToRows(inquiries: ReadonlyArray<Inquiry>): InquiryRow[] {
  return inquiries.map(mapInquiryToRow);
}

/**
 * Normalizes a search input string by trimming whitespace and lowercasing.
 */
export function normalizeInquirySearchQuery(query: string): string {
  return query.trim().toLowerCase();
}

/**
 * Checks whether a table row matches the search query across name, email, or message.
 */
export function matchesInquirySearch(row: InquiryRow, query: string): boolean {
  const normalized = normalizeInquirySearchQuery(query);
  if (!normalized) {
    return true;
  }
  return (
    row.name.toLowerCase().includes(normalized) ||
    row.email.toLowerCase().includes(normalized) ||
    row.phone.toLowerCase().includes(normalized) ||
    row.message.toLowerCase().includes(normalized)
  );
}

/**
 * Filters inquiry rows by search query without mutating the source array.
 */
export function filterInquiryRows(rows: ReadonlyArray<InquiryRow>, query: string): InquiryRow[] {
  if (!normalizeInquirySearchQuery(query)) {
    return [...rows];
  }
  return rows.filter((row) => matchesInquirySearch(row, query));
}

/**
 * Sorts inquiry rows by submission timestamp (`latest` or `oldest`) without mutating the source array.
 */
export function sortInquiryRows(
  rows: ReadonlyArray<InquiryRow>,
  sortOrder: InquirySortOrder
): InquiryRow[] {
  return [...rows].sort((a, b) => {
    const aTime = Date.parse(a.createdAt);
    const bTime = Date.parse(b.createdAt);
    const safeATime = Number.isNaN(aTime) ? 0 : aTime;
    const safeBTime = Number.isNaN(bTime) ? 0 : bTime;

    if (sortOrder === 'oldest') {
      return safeATime - safeBTime || a.id - b.id;
    }
    return safeBTime - safeATime || b.id - a.id;
  });
}

/**
 * Computes total page count from item total and page size.
 */
export function calculatePageCount(total: number, pageSize: number): number {
  if (!Number.isFinite(total) || !Number.isFinite(pageSize) || total <= 0 || pageSize <= 0) {
    return 0;
  }
  return Math.ceil(total / pageSize);
}

/**
 * Clamps a 0-indexed page index within `[0, pageCount - 1]` (or `0` when empty).
 */
export function clampPageIndex(pageIndex: number, pageCount: number): number {
  if (
    !Number.isFinite(pageIndex) ||
    !Number.isFinite(pageCount) ||
    pageIndex <= 0 ||
    pageCount <= 0
  ) {
    return 0;
  }
  return Math.min(Math.trunc(pageIndex), Math.max(0, Math.trunc(pageCount) - 1));
}

/**
 * Converts TanStack Table 0-indexed pagination state into 1-indexed API query params.
 */
export function buildInquiryQueryParams(pagination: PaginationState): InquiryListQueryParams {
  const page = Number.isFinite(pagination.pageIndex)
    ? Math.max(1, Math.trunc(pagination.pageIndex) + 1)
    : 1;
  const pageSize = Number.isFinite(pagination.pageSize)
    ? Math.max(1, Math.trunc(pagination.pageSize))
    : DEFAULT_INQUIRIES_PAGE_SIZE;

  return {
    page,
    page_size: pageSize,
  };
}

/**
 * Resolves the next pagination state, resetting to the first page whenever pageSize changes
 * and clamping pageIndex within bounds otherwise.
 */
export function resolveNextPagination(
  current: PaginationState,
  updater: Updater<PaginationState>,
  pageCount: number
): PaginationState {
  const next = functionalUpdate(updater, current);
  const nextPageSize =
    Number.isFinite(next.pageSize) && next.pageSize >= 1
      ? Math.trunc(next.pageSize)
      : current.pageSize;

  if (nextPageSize !== current.pageSize) {
    return {
      pageIndex: 0,
      pageSize: nextPageSize,
    };
  }

  const nextPageIndex =
    pageCount > 0
      ? clampPageIndex(next.pageIndex, pageCount)
      : Number.isFinite(next.pageIndex)
        ? Math.max(0, Math.trunc(next.pageIndex))
        : 0;

  return {
    pageIndex: nextPageIndex,
    pageSize: nextPageSize,
  };
}

/**
 * Calculates the 1-indexed inclusive display range `{ start, end }` for the current page.
 */
export function getPaginationRange(
  pagination: PaginationState,
  total: number
): { start: number; end: number } {
  if (
    !Number.isFinite(total) ||
    !Number.isFinite(pagination.pageSize) ||
    !Number.isFinite(pagination.pageIndex) ||
    total <= 0 ||
    pagination.pageSize <= 0
  ) {
    return { start: 0, end: 0 };
  }

  const safeTotal = Math.trunc(total);
  const safePageSize = Math.trunc(pagination.pageSize);
  const pageCount = calculatePageCount(safeTotal, safePageSize);
  const safePageIndex = clampPageIndex(pagination.pageIndex, pageCount);

  const start = Math.min(safeTotal, safePageIndex * safePageSize + 1);
  const end = Math.min(safeTotal, (safePageIndex + 1) * safePageSize);

  return { start, end };
}

/**
 * Safely narrows TanStack Table's `onGlobalFilterChange` updater into a string.
 */
export function resolveSearchUpdater(updater: unknown, prev: string): string {
  const nextValue =
    typeof updater === 'function' ? (updater as (current: string) => unknown)(prev) : updater;

  if (typeof nextValue === 'string') {
    return nextValue;
  }

  if (nextValue === null || nextValue === undefined) {
    return '';
  }

  if (typeof nextValue === 'number' || typeof nextValue === 'boolean') {
    return String(nextValue);
  }

  return '';
}

export const inquiriesTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: {
    includesString: filterFn_includesString,
  },
});

const columnHelper = createColumnHelper<typeof inquiriesTableFeatures, InquiryRow>();

export const inquiryColumns = columnHelper.columns([
  columnHelper.accessor('name', {
    id: 'name',
    header: 'Name',
    enableGlobalFilter: true,
    cell: (info) => info.getValue(),
  }),
  columnHelper.accessor('email', {
    id: 'contact',
    header: 'Contact',
    enableGlobalFilter: true,
    cell: (info) => info.getValue(),
  }),
  columnHelper.accessor('message', {
    id: 'message',
    header: 'Message',
    enableGlobalFilter: true,
    cell: (info) => info.getValue(),
  }),
  columnHelper.accessor('formattedDate', {
    id: 'created_at',
    header: 'Submitted',
    enableGlobalFilter: false,
    cell: (info) => info.getValue(),
  }),
  columnHelper.display({
    id: 'actions',
    header: 'Action',
  }),
]);

/**
 * Manages server-paginated inquiry fetching, search filtering, row mapping,
 * and TanStack Table v9 configuration for the admin Inquiries table.
 */
export function useInquiriesTable(options: UseInquiriesTableOptions = {}): UseInquiriesTableReturn {
  const initialPageSize =
    typeof options.initialPageSize === 'number' &&
    Number.isFinite(options.initialPageSize) &&
    options.initialPageSize >= 1
      ? Math.trunc(options.initialPageSize)
      : DEFAULT_INQUIRIES_PAGE_SIZE;

  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [hasNextCursor, setHasNextCursor] = useState<boolean>(false);
  const [hasPreviousCursor, setHasPreviousCursor] = useState<boolean>(false);
  const [pagination, setPagination] = useState<PaginationState>(() => ({
    pageIndex: 0,
    pageSize: initialPageSize,
  }));
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<InquirySortOrder>('latest');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    let isCancelled = false;
    const requestId = ++requestIdRef.current;

    void listInquiries(
      buildInquiryQueryParams({
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
      })
    )
      .then((response) => {
        if (!isCancelled && isMountedRef.current && requestId === requestIdRef.current) {
          setInquiries(response.data);
          setTotal(response.total);
          setHasNextCursor(response.next !== null);
          setHasPreviousCursor(response.previous !== null);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!isCancelled && isMountedRef.current && requestId === requestIdRef.current) {
          setError(err instanceof Error ? err.message : 'Failed to load inquiries');
        }
      })
      .finally(() => {
        if (!isCancelled && isMountedRef.current && requestId === requestIdRef.current) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
      isMountedRef.current = false;
    };
  }, [pagination.pageIndex, pagination.pageSize]);

  const rows = useMemo(
    () => sortInquiryRows(mapInquiriesToRows(inquiries), sortOrder),
    [inquiries, sortOrder]
  );
  const normalizedSearchQuery = useMemo(
    () => normalizeInquirySearchQuery(searchQuery),
    [searchQuery]
  );
  const pageCount = calculatePageCount(total, pagination.pageSize);

  const applyPaginationUpdate = useCallback(
    (updater: Updater<PaginationState>) => {
      const next = resolveNextPagination(pagination, updater, pageCount);
      if (next.pageIndex !== pagination.pageIndex || next.pageSize !== pagination.pageSize) {
        setIsLoading(true);
        setError(null);
        setPagination(next);
      }
    },
    [pagination, pageCount]
  );

  const refetch = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);

    try {
      const response = await listInquiries(
        buildInquiryQueryParams({
          pageIndex: pagination.pageIndex,
          pageSize: pagination.pageSize,
        })
      );
      if (isMountedRef.current && requestId === requestIdRef.current) {
        setInquiries(response.data);
        setTotal(response.total);
        setHasNextCursor(response.next !== null);
        setHasPreviousCursor(response.previous !== null);
      }
    } catch (err: unknown) {
      if (isMountedRef.current && requestId === requestIdRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to load inquiries');
      }
    } finally {
      if (isMountedRef.current && requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [pagination.pageIndex, pagination.pageSize]);

  const table = useTable({
    features: inquiriesTableFeatures,
    columns: inquiryColumns,
    data: rows,
    manualPagination: true,
    autoResetPageIndex: false,
    rowCount: total,
    pageCount,
    globalFilterFn: 'includesString',
    getRowId: (row) => String(row.id),
    state: {
      pagination,
      globalFilter: normalizedSearchQuery,
    },
    onPaginationChange: applyPaginationUpdate,
    onGlobalFilterChange: (updater: unknown) => {
      setSearchQuery((prev) => resolveSearchUpdater(updater, prev));
    },
  });

  const clearSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  const setPageIndex = useCallback(
    (pageIndex: number) => {
      table.setPageIndex(pageIndex);
    },
    [table]
  );

  const setPageSize = useCallback(
    (pageSize: number) => {
      table.setPageSize(pageSize);
    },
    [table]
  );

  const nextPage = useCallback(() => {
    table.nextPage();
  }, [table]);

  const previousPage = useCallback(() => {
    table.previousPage();
  }, [table]);

  const range = useMemo(() => getPaginationRange(pagination, total), [pagination, total]);

  return {
    table,
    rows,
    total,
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    pageCount,
    pageSizeOptions: INQUIRIES_PAGE_SIZE_OPTIONS,
    searchQuery,
    setSearchQuery,
    clearSearch,
    sortOrder,
    setSortOrder,
    setPageIndex,
    setPageSize,
    nextPage,
    previousPage,
    canPreviousPage: table.getCanPreviousPage(),
    canNextPage: table.getCanNextPage(),
    hasNextCursor,
    hasPreviousCursor,
    range,
    isLoading,
    error,
    refetch,
  };
}
