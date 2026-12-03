import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Inquiry } from '../types.ts';
import {
  DEFAULT_INQUIRIES_PAGE_SIZE,
  INQUIRIES_PAGE_SIZE_OPTIONS,
  buildInquiryQueryParams,
  calculatePageCount,
  clampPageIndex,
  filterInquiryRows,
  formatInquiryDate,
  getPaginationRange,
  inquiriesTableFeatures,
  inquiryColumns,
  mapInquiriesToRows,
  mapInquiryToRow,
  matchesInquirySearch,
  normalizeInquirySearchQuery,
  resolveNextPagination,
  resolveSearchUpdater,
  sortInquiryRows,
  type InquiryRow,
} from '../hooks/useInquiriesTable.ts';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const inquiryFixtures: Inquiry[] = [
  {
    id: 1,
    data: {
      name: 'Alice Vance',
      email: 'alice.vance@example.com',
      message: 'Need assistance with corporate governance and board filings.',
    },
    created_at: '2026-01-15T12:00:00Z',
    replied: false,
  },
  {
    id: 2,
    data: {
      name: 'Marcus Sterling',
      email: 'm.sterling@lawclient.org',
      message: 'Following up on contract review.\nPlease call back tomorrow.',
    },
    created_at: '2026-02-03T15:45:00Z',
    replied: true,
  },
  {
    id: 3,
    data: {
      name: 'Elena Rostova',
      email: 'elena@meridian-ventures.io',
      message: 'Trademark registration inquiry for two new product names.',
    },
    created_at: '2026-03-22T18:10:00Z',
    replied: false,
  },
];

// ---------------------------------------------------------------------------
// Mapping Helpers
// ---------------------------------------------------------------------------

void describe('formatInquiryDate', () => {
  void it('formats valid ISO timestamps into a readable month/day/year string', () => {
    const iso = '2026-01-15T12:00:00Z';
    const expected = new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const formatted = formatInquiryDate(iso);

    assert.strictEqual(formatted, expected);
    assert.match(formatted, /Jan\s+15,\s+2026/);
  });

  void it('falls back safely on invalid or empty timestamps without returning Invalid Date', () => {
    assert.strictEqual(formatInquiryDate('not-a-date'), 'not-a-date');
    assert.strictEqual(formatInquiryDate('  custom-date  '), 'custom-date');
    assert.strictEqual(formatInquiryDate(''), '—');
    assert.strictEqual(formatInquiryDate('   '), '—');
    assert.notStrictEqual(formatInquiryDate('bad-input'), 'Invalid Date');
  });
});

void describe('mapInquiryToRow and mapInquiriesToRows', () => {
  void it('maps Inquiry payloads into flattened InquiryRow records and preserves multiline messages', () => {
    const secondInquiry = inquiryFixtures[1];
    assert.ok(secondInquiry);

    const row = mapInquiryToRow(secondInquiry);
    assert.deepStrictEqual(row, {
      id: 2,
      name: 'Marcus Sterling',
      email: 'm.sterling@lawclient.org',
      phone: '',
      message: 'Following up on contract review.\nPlease call back tomorrow.',
      replied: true,
      createdAt: '2026-02-03T15:45:00Z',
      formattedDate: formatInquiryDate('2026-02-03T15:45:00Z'),
    });
  });

  void it('maps arrays of inquiries and handles empty arrays', () => {
    assert.deepStrictEqual(mapInquiriesToRows([]), []);

    const rows = mapInquiriesToRows(inquiryFixtures);
    assert.strictEqual(rows.length, 3);
    assert.deepStrictEqual(
      rows.map((row) => row.id),
      [1, 2, 3]
    );
    assert.deepStrictEqual(
      rows.map((row) => row.name),
      ['Alice Vance', 'Marcus Sterling', 'Elena Rostova']
    );
  });
});

// ---------------------------------------------------------------------------
// Search & Filtering Helpers
// ---------------------------------------------------------------------------

void describe('normalizeInquirySearchQuery', () => {
  void it('trims whitespace and lowercases search queries', () => {
    assert.strictEqual(normalizeInquirySearchQuery(''), '');
    assert.strictEqual(normalizeInquirySearchQuery('   '), '');
    assert.strictEqual(
      normalizeInquirySearchQuery('  Alice.VANCE@Example.COM \n'),
      'alice.vance@example.com'
    );
  });
});

void describe('matchesInquirySearch', () => {
  const rows: InquiryRow[] = mapInquiriesToRows(inquiryFixtures);

  void it('returns true for empty or whitespace-only queries', () => {
    const firstRow = rows[0];
    assert.ok(firstRow);

    assert.strictEqual(matchesInquirySearch(firstRow, ''), true);
    assert.strictEqual(matchesInquirySearch(firstRow, '   \t  '), true);
  });

  void it('matches case-insensitively across name, email, and message with padded queries', () => {
    const firstRow = rows[0];
    const secondRow = rows[1];
    const thirdRow = rows[2];
    assert.ok(firstRow && secondRow && thirdRow);

    assert.strictEqual(matchesInquirySearch(firstRow, '  ALICE  '), true);
    assert.strictEqual(matchesInquirySearch(secondRow, 'LAWCLIENT.ORG'), true);
    assert.strictEqual(matchesInquirySearch(thirdRow, 'trademark registration'), true);
  });

  void it('returns false when query does not match name, email, or message', () => {
    const firstRow = rows[0];
    assert.ok(firstRow);

    assert.strictEqual(matchesInquirySearch(firstRow, 'nonexistent-term'), false);
    assert.strictEqual(matchesInquirySearch(firstRow, '2026'), false);
  });
});

void describe('filterInquiryRows', () => {
  void it('returns a non-mutating copy of all rows when query is empty or whitespace', () => {
    const rows = mapInquiriesToRows(inquiryFixtures);
    const filtered = filterInquiryRows(rows, '   ');

    assert.notStrictEqual(filtered, rows);
    assert.deepStrictEqual(filtered, rows);
  });

  void it('filters matching rows without mutating the source array', () => {
    const rows = mapInquiriesToRows(inquiryFixtures);
    const originalLength = rows.length;

    const byMessage = filterInquiryRows(rows, 'contract review');
    assert.deepStrictEqual(
      byMessage.map((row) => row.id),
      [2]
    );

    const byEmailDomain = filterInquiryRows(rows, 'meridian-ventures');
    assert.deepStrictEqual(
      byEmailDomain.map((row) => row.id),
      [3]
    );

    const noMatches = filterInquiryRows(rows, 'not-present-anywhere');
    assert.deepStrictEqual(noMatches, []);
    assert.strictEqual(rows.length, originalLength);
  });
});

void describe('resolveSearchUpdater', () => {
  void it('resolves direct strings, functional updaters, and empty resets', () => {
    assert.strictEqual(resolveSearchUpdater('corporate', 'old'), 'corporate');
    assert.strictEqual(
      resolveSearchUpdater((prev: string) => `${prev}-next`, 'base'),
      'base-next'
    );
    assert.strictEqual(resolveSearchUpdater(undefined, 'old'), '');
    assert.strictEqual(resolveSearchUpdater(null, 'old'), '');
    assert.strictEqual(resolveSearchUpdater(42, 'old'), '42');
  });
});

// ---------------------------------------------------------------------------
// Pagination Helpers
// ---------------------------------------------------------------------------

void describe('calculatePageCount', () => {
  void it('returns 0 when total or pageSize is zero, negative, or non-finite', () => {
    assert.strictEqual(calculatePageCount(0, 10), 0);
    assert.strictEqual(calculatePageCount(-5, 10), 0);
    assert.strictEqual(calculatePageCount(25, 0), 0);
    assert.strictEqual(calculatePageCount(25, -10), 0);
    assert.strictEqual(calculatePageCount(Number.NaN, 10), 0);
    assert.strictEqual(calculatePageCount(25, Number.POSITIVE_INFINITY), 0);
  });

  void it('calculates ceiling page counts accurately', () => {
    assert.strictEqual(calculatePageCount(10, 10), 1);
    assert.strictEqual(calculatePageCount(20, 10), 2);
    assert.strictEqual(calculatePageCount(21, 10), 3);
    assert.strictEqual(calculatePageCount(1, 50), 1);
  });
});

void describe('clampPageIndex', () => {
  void it('clamps negative, NaN, out-of-bounds, and zero-pageCount indices', () => {
    assert.strictEqual(clampPageIndex(-3, 5), 0);
    assert.strictEqual(clampPageIndex(Number.NaN, 5), 0);
    assert.strictEqual(clampPageIndex(0, 0), 0);
    assert.strictEqual(clampPageIndex(3, 0), 0);
    assert.strictEqual(clampPageIndex(5, 3), 2);
    assert.strictEqual(clampPageIndex(3, 3), 2);
    assert.strictEqual(clampPageIndex(1.9, 3), 1);
    assert.strictEqual(clampPageIndex(2, 3), 2);
  });
});

void describe('buildInquiryQueryParams', () => {
  void it('converts 0-indexed PaginationState into 1-indexed API query params', () => {
    assert.deepStrictEqual(buildInquiryQueryParams({ pageIndex: 0, pageSize: 10 }), {
      page: 1,
      page_size: 10,
    });
    assert.deepStrictEqual(buildInquiryQueryParams({ pageIndex: 2, pageSize: 25 }), {
      page: 3,
      page_size: 25,
    });
    assert.deepStrictEqual(
      buildInquiryQueryParams(
        { pageIndex: 2, pageSize: 25 },
        { order_by: 1, search: '  alice ', replied: true }
      ),
      {
        page: 3,
        page_size: 25,
        order_by: 1,
        search: 'alice',
        replied: true,
      }
    );
  });

  void it('clamps invalid pagination numbers to valid positive integers', () => {
    assert.deepStrictEqual(buildInquiryQueryParams({ pageIndex: -4, pageSize: 0 }), {
      page: 1,
      page_size: 1,
    });
    assert.deepStrictEqual(
      buildInquiryQueryParams({ pageIndex: Number.NaN, pageSize: Number.NaN }),
      {
        page: 1,
        page_size: DEFAULT_INQUIRIES_PAGE_SIZE,
      }
    );
  });
});

void describe('resolveNextPagination', () => {
  void it('supports object values and updater functions while clamping pageIndex', () => {
    const current = { pageIndex: 1, pageSize: 10 };

    assert.deepStrictEqual(resolveNextPagination(current, { pageIndex: 2, pageSize: 10 }, 3), {
      pageIndex: 2,
      pageSize: 10,
    });
    assert.deepStrictEqual(
      resolveNextPagination(current, (prev) => ({ ...prev, pageIndex: prev.pageIndex + 5 }), 3),
      {
        pageIndex: 2,
        pageSize: 10,
      }
    );
    assert.deepStrictEqual(resolveNextPagination(current, { pageIndex: -2, pageSize: 10 }, 3), {
      pageIndex: 0,
      pageSize: 10,
    });
  });

  void it('resets pageIndex to 0 whenever pageSize changes', () => {
    const current = { pageIndex: 2, pageSize: 10 };

    assert.deepStrictEqual(resolveNextPagination(current, { pageIndex: 2, pageSize: 20 }, 3), {
      pageIndex: 0,
      pageSize: 20,
    });
    assert.deepStrictEqual(
      resolveNextPagination(current, (prev) => ({ ...prev, pageSize: 50 }), 3),
      {
        pageIndex: 0,
        pageSize: 50,
      }
    );
  });

  void it('keeps current pageSize when updater supplies invalid pageSize and handles pageCount 0', () => {
    const current = { pageIndex: 1, pageSize: 10 };

    assert.deepStrictEqual(resolveNextPagination(current, { pageIndex: 2, pageSize: 0 }, 0), {
      pageIndex: 2,
      pageSize: 10,
    });
    assert.deepStrictEqual(
      resolveNextPagination(current, { pageIndex: Number.NaN, pageSize: -5 }, 0),
      {
        pageIndex: 0,
        pageSize: 10,
      }
    );
  });
});

void describe('getPaginationRange', () => {
  void it('returns zero range when total or pageSize is invalid/empty', () => {
    assert.deepStrictEqual(getPaginationRange({ pageIndex: 0, pageSize: 10 }, 0), {
      start: 0,
      end: 0,
    });
    assert.deepStrictEqual(getPaginationRange({ pageIndex: 0, pageSize: 0 }, 25), {
      start: 0,
      end: 0,
    });
  });

  void it('computes 1-indexed start and end bounds across full and partial pages', () => {
    assert.deepStrictEqual(getPaginationRange({ pageIndex: 0, pageSize: 10 }, 25), {
      start: 1,
      end: 10,
    });
    assert.deepStrictEqual(getPaginationRange({ pageIndex: 2, pageSize: 10 }, 25), {
      start: 21,
      end: 25,
    });
    assert.deepStrictEqual(getPaginationRange({ pageIndex: 9, pageSize: 10 }, 25), {
      start: 21,
      end: 25,
    });
  });
});

// ---------------------------------------------------------------------------
// TanStack Table v9 Features & Columns
// ---------------------------------------------------------------------------

void describe('inquiriesTableFeatures and inquiryColumns', () => {
  void it('exports default pagination constants', () => {
    assert.strictEqual(DEFAULT_INQUIRIES_PAGE_SIZE, 10);
    assert.deepStrictEqual(INQUIRIES_PAGE_SIZE_OPTIONS, [10, 20, 50]);
  });

  void it('defines the six expected inquiry columns and global filter flags', () => {
    assert.deepStrictEqual(
      inquiryColumns.map((column) => column.id),
      ['name', 'contact', 'message', 'created_at', 'status', 'actions']
    );
    assert.deepStrictEqual(
      inquiryColumns.map((column) => column.header),
      ['Name', 'Contact', 'Message', 'Submitted', 'Status', 'Action']
    );
    assert.deepStrictEqual(
      inquiryColumns.map((column) => column.enableGlobalFilter),
      [true, true, true, false, false, undefined]
    );
    assert.deepStrictEqual(
      inquiryColumns.map((column) => ('accessorKey' in column ? column.accessorKey : undefined)),
      ['name', 'email', 'message', 'formattedDate', 'replied', undefined]
    );
  });

  void it('registers TanStack Table v9 filtering and pagination features', () => {
    assert.ok(inquiriesTableFeatures.columnFilteringFeature);
    assert.ok(inquiriesTableFeatures.globalFilteringFeature);
    assert.ok(inquiriesTableFeatures.rowPaginationFeature);
    assert.strictEqual(typeof inquiriesTableFeatures.filteredRowModel, 'function');
    assert.strictEqual(typeof inquiriesTableFeatures.filterFns.includesString, 'function');
  });
});

void describe('sortInquiryRows', () => {
  void it('sorts rows by latest or oldest createdAt without mutating input', () => {
    const rows = mapInquiriesToRows(inquiryFixtures);
    const originalIds = rows.map((row) => row.id);

    const latest = sortInquiryRows(rows, 'latest');
    const oldest = sortInquiryRows(rows, 'oldest');

    assert.deepStrictEqual(
      rows.map((row) => row.id),
      originalIds
    );
    assert.deepStrictEqual(
      latest.map((row) => row.id),
      [3, 2, 1]
    );
    assert.deepStrictEqual(
      oldest.map((row) => row.id),
      [1, 2, 3]
    );
  });
});
