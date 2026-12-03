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
import { toast } from 'react-toastify';
import { listInquiries, patchInquiryReplied } from '../api/inquiries-api.ts';
import type { Inquiry, InquiryListQueryParams, InquiryOrder } from '../types.ts';

export const DEFAULT_INQUIRIES_PAGE_SIZE = 10;
export const INQUIRIES_PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export type InquiryItem = Inquiry;
export type InquirySortOrder = 'latest' | 'oldest';
export type InquiryRepliedFilter = 'all' | 'replied' | 'pending';

export interface InquiryUrlSearchState {
  page?: number;
  page_size?: number;
  order_by?: InquiryOrder;
  search?: string;
  replied?: boolean;
}

export interface InquiryRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  message: string;
  replied: boolean;
  createdAt: string;
  formattedDate: string;
}

export interface UseInquiriesTableOptions {
  initialPage?: number;
  initialPageSize?: number;
  initialOrderBy?: InquiryOrder;
  initialSearch?: string;
  initialReplied?: boolean;
  onUrlStateChange?: (state: InquiryUrlSearchState) => void;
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
  repliedFilter: InquiryRepliedFilter;
  setRepliedFilter: (filter: InquiryRepliedFilter) => void;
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
  updatingInquiryIds: ReadonlySet<number>;
  toggleReplied: (id: number, nextReplied: boolean) => Promise<void>;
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
    replied: inquiry.replied,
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

export function orderToSortOrder(order?: InquiryOrder): InquirySortOrder {
  return order === 1 ? 'oldest' : 'latest';
}

export function sortOrderToApiOrder(sortOrder: InquirySortOrder): InquiryOrder {
  return sortOrder === 'oldest' ? 1 : -1;
}

export function repliedParamToFilter(replied?: boolean): InquiryRepliedFilter {
  if (replied === true) {
    return 'replied';
  }
  if (replied === false) {
    return 'pending';
  }
  return 'all';
}

export function repliedFilterToParam(filter: InquiryRepliedFilter): boolean | undefined {
  if (filter === 'replied') {
    return true;
  }
  if (filter === 'pending') {
    return false;
  }
  return undefined;
}

/**
 * Converts TanStack Table 0-indexed pagination state and active filters into API query params.
 */
export function buildInquiryQueryParams(
  pagination: PaginationState,
  filters?: {
    order_by?: InquiryOrder;
    search?: string;
    replied?: boolean;
  }
): InquiryListQueryParams {
  const page = Number.isFinite(pagination.pageIndex)
    ? Math.max(1, Math.trunc(pagination.pageIndex) + 1)
    : 1;
  const pageSize = Number.isFinite(pagination.pageSize)
    ? Math.max(1, Math.trunc(pagination.pageSize))
    : DEFAULT_INQUIRIES_PAGE_SIZE;

  const trimmedSearch = typeof filters?.search === 'string' ? filters.search.trim() : '';

  return {
    page,
    page_size: pageSize,
    ...(filters?.order_by !== undefined ? { order_by: filters.order_by } : {}),
    ...(trimmedSearch.length > 0 ? { search: trimmedSearch } : {}),
    ...(filters?.replied !== undefined ? { replied: filters.replied } : {}),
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
  columnHelper.accessor('replied', {
    id: 'status',
    header: 'Status',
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
  const initialPage =
    typeof options.initialPage === 'number' &&
    Number.isFinite(options.initialPage) &&
    options.initialPage >= 1
      ? Math.trunc(options.initialPage)
      : 1;
  const initialPageSize =
    typeof options.initialPageSize === 'number' &&
    Number.isFinite(options.initialPageSize) &&
    options.initialPageSize >= 1
      ? Math.trunc(options.initialPageSize)
      : DEFAULT_INQUIRIES_PAGE_SIZE;
  const initialSortOrder = orderToSortOrder(options.initialOrderBy);
  const initialSearch = typeof options.initialSearch === 'string' ? options.initialSearch : '';
  const initialRepliedFilter = repliedParamToFilter(options.initialReplied);

  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [hasNextCursor, setHasNextCursor] = useState<boolean>(false);
  const [hasPreviousCursor, setHasPreviousCursor] = useState<boolean>(false);
  const [pagination, setPagination] = useState<PaginationState>(() => ({
    pageIndex: initialPage - 1,
    pageSize: initialPageSize,
  }));
  const [searchQuery, setSearchQueryState] = useState<string>(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState<string>(initialSearch.trim());
  const [sortOrder, setSortOrderState] = useState<InquirySortOrder>(initialSortOrder);
  const [repliedFilter, setRepliedFilterState] =
    useState<InquiryRepliedFilter>(initialRepliedFilter);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingInquiryIds, setUpdatingInquiryIds] = useState<Set<number>>(() => new Set());

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const updatingIdsRef = useRef<Set<number>>(new Set());
  const onUrlStateChangeRef = useRef(options.onUrlStateChange);

  useEffect(() => {
    onUrlStateChangeRef.current = options.onUrlStateChange;
  }, [options.onUrlStateChange]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed === debouncedSearch) {
      return;
    }

    const timer = setTimeout(() => {
      setIsLoading(true);
      setError(null);
      setDebouncedSearch(trimmed);
      setPagination((prev) => (prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }));
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [searchQuery, debouncedSearch]);

  const apiOrder = sortOrderToApiOrder(sortOrder);
  const apiReplied = repliedFilterToParam(repliedFilter);

  useEffect(() => {
    onUrlStateChangeRef.current?.({
      page: pagination.pageIndex + 1,
      page_size: pagination.pageSize,
      order_by: apiOrder,
      ...(debouncedSearch.length > 0 ? { search: debouncedSearch } : {}),
      ...(apiReplied !== undefined ? { replied: apiReplied } : {}),
    });
  }, [pagination.pageIndex, pagination.pageSize, apiOrder, debouncedSearch, apiReplied]);

  useEffect(() => {
    isMountedRef.current = true;
    let isCancelled = false;
    const requestId = ++requestIdRef.current;

    void listInquiries(
      buildInquiryQueryParams(
        {
          pageIndex: pagination.pageIndex,
          pageSize: pagination.pageSize,
        },
        {
          order_by: apiOrder,
          search: debouncedSearch,
          replied: apiReplied,
        }
      )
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
  }, [pagination.pageIndex, pagination.pageSize, apiOrder, debouncedSearch, apiReplied]);

  const rows = useMemo(() => mapInquiriesToRows(inquiries), [inquiries]);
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
        buildInquiryQueryParams(
          {
            pageIndex: pagination.pageIndex,
            pageSize: pagination.pageSize,
          },
          {
            order_by: apiOrder,
            search: debouncedSearch,
            replied: apiReplied,
          }
        )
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
  }, [pagination.pageIndex, pagination.pageSize, apiOrder, debouncedSearch, apiReplied]);

  const table = useTable({
    features: inquiriesTableFeatures,
    columns: inquiryColumns,
    data: rows,
    manualPagination: true,
    manualFiltering: true,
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
      setSearchQueryState((prev) => resolveSearchUpdater(updater, prev));
    },
  });

  const setSearchQuery = useCallback((query: string) => {
    setSearchQueryState(query);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchQueryState('');
    if (debouncedSearch !== '') {
      setIsLoading(true);
      setError(null);
      setDebouncedSearch('');
      setPagination((prev) => (prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }));
    }
  }, [debouncedSearch]);

  const setSortOrder = useCallback((order: InquirySortOrder) => {
    setIsLoading(true);
    setError(null);
    setSortOrderState(order);
    setPagination((prev) => (prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }));
  }, []);

  const setRepliedFilter = useCallback((filter: InquiryRepliedFilter) => {
    setIsLoading(true);
    setError(null);
    setRepliedFilterState(filter);
    setPagination((prev) => (prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }));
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

  const toggleReplied = useCallback(async (id: number, nextReplied: boolean) => {
    if (updatingIdsRef.current.has(id)) {
      return;
    }

    updatingIdsRef.current.add(id);
    setUpdatingInquiryIds(new Set(updatingIdsRef.current));
    setInquiries((prev) =>
      prev.map((item) => (item.id === id ? { ...item, replied: nextReplied } : item))
    );

    try {
      const updated = await patchInquiryReplied(id, { replied: nextReplied });
      if (isMountedRef.current && updated) {
        setInquiries((prev) => prev.map((item) => (item.id === id ? updated : item)));
      }
      toast.success(nextReplied ? 'Marked as replied.' : 'Marked as pending.');
    } catch (err: unknown) {
      if (isMountedRef.current) {
        setInquiries((prev) =>
          prev.map((item) => (item.id === id ? { ...item, replied: !nextReplied } : item))
        );
      }
      toast.error(err instanceof Error ? err.message : 'Failed to update inquiry status.');
    } finally {
      updatingIdsRef.current.delete(id);
      if (isMountedRef.current) {
        setUpdatingInquiryIds(new Set(updatingIdsRef.current));
      }
    }
  }, []);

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
    repliedFilter,
    setRepliedFilter,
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
    updatingInquiryIds,
    toggleReplied,
    refetch,
  };
}
