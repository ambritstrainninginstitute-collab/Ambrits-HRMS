import React, { useState, useMemo } from 'react';
import HrmsIcon from './HrmsIcon';

/**
 * Generic, reusable, high-performance Data Table component.
 * Features:
 * - Configurable columns: { key, header, render, sortable, align, width }
 * - Global text search / filter across all searchable fields
 * - Column sorting (asc / desc)
 * - Client-side pagination with configurable page size
 * - Loading and empty state UI
 * - Custom action slot (e.g. export, filter buttons)
 */
export default function DataTable({
  columns = [],
  data = [],
  isLoading = false,
  emptyMessage = 'No records found',
  searchPlaceholder = 'Search records...',
  initialSort = { key: null, direction: 'asc' },
  pageSize = 10,
  actionSlot = null,
  // Extra row fields to search besides the visible columns — e.g. a field
  // shown only inside another column's custom render (merchant, employeeId).
  searchKeys = [],
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState(initialSort);
  const [currentPage, setCurrentPage] = useState(1);

  // 1. Filtered Data
  const filteredData = useMemo(() => {
    if (!searchTerm.trim()) return data;
    const term = searchTerm.toLowerCase();
    const keys = [...columns.map((c) => c.key), ...searchKeys];
    return data.filter((row) =>
      keys.some((key) => {
        const val = row[key];
        if (val == null) return false;
        return String(val).toLowerCase().includes(term);
      }),
    );
  }, [data, searchTerm, columns, searchKeys]);

  // 2. Sorted Data
  const sortedData = useMemo(() => {
    if (!sortConfig.key) return filteredData;
    const sorted = [...filteredData];
    sorted.sort((a, b) => {
      const valA = a[sortConfig.key];
      const valB = b[sortConfig.key];
      if (valA == null && valB == null) return 0;
      if (valA == null) return 1;
      if (valB == null) return -1;

      let cmp = 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        cmp = valA - valB;
      } else {
        cmp = String(valA).localeCompare(String(valB));
      }
      return sortConfig.direction === 'asc' ? cmp : -cmp;
    });
    return sorted;
  }, [filteredData, sortConfig]);

  // 3. Paginated Data
  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const handleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: 'asc' };
    });
  };

  return (
    <div className="hrms-card" style={{ padding: 0, overflow: 'hidden' }}>
      {/* ── Toolbar: Search & Action Slots ── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          padding: '14px 18px',
          borderBottom: '1px solid #e5e7eb',
          background: '#f9fafb',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ position: 'relative', minWidth: '240px', flex: '1 1 auto' }}>
          <input
            type="text"
            className="hrms-cell-input"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder={searchPlaceholder}
            style={{ width: '100%', paddingLeft: '32px', boxSizing: 'border-box', textAlign: 'left' }}
          />
          <span
            style={{
              position: 'absolute',
              left: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#9ca3af',
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <HrmsIcon name="search" size={14} />
          </span>
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setCurrentPage(1);
              }}
              style={{
                position: 'absolute',
                right: '8px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                color: '#9ca3af',
                cursor: 'pointer',
                fontSize: '12px',
              }}
            >
              ✕
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', maxWidth: '100%' }}>
          <span className="hrms-count-chip" style={{ margin: 0 }}>
            {sortedData.length} records
          </span>
          {actionSlot}
        </div>
      </div>

      {/* ── Table Container ── */}
      <div className="hrms-table-container hrms-table-flush hrms-datatable" style={{ margin: 0 }}>
        <table className="hrms-table">
          <thead>
            <tr>
              {columns.map((col) => {
                const isCurrentSort = sortConfig.key === col.key;
                return (
                  <th
                    key={col.key}
                    onClick={() => col.sortable !== false && handleSort(col.key)}
                    style={{
                      cursor: col.sortable !== false ? 'pointer' : 'default',
                      userSelect: 'none',
                      textAlign: col.align || 'left',
                      width: col.width || 'auto',
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        justifyContent: col.align === 'right' ? 'flex-end' : col.align === 'center' ? 'center' : 'flex-start',
                      }}
                    >
                      {col.header}
                      {col.sortable !== false && (
                        <span style={{ color: isCurrentSort ? '#0a4ca3' : '#9ca3af', fontSize: '11px' }}>
                          {isCurrentSort ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '⇅'}
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} style={{ textAlign: 'center', padding: '36px', color: '#6b7280' }}>
                  <div style={{ fontSize: '20px', marginBottom: '8px' }}>⏳</div>
                  Loading records...
                </td>
              </tr>
            ) : paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={{ textAlign: 'center', padding: '36px', color: '#6b7280' }}>
                  <div style={{ fontSize: '20px', marginBottom: '8px' }}>📂</div>
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paginatedData.map((row, idx) => (
                <tr key={row.id || row.key || idx} data-testid={row.id ? `row-${row.id}` : undefined}>
                  {columns.map((col) => (
                    <td key={col.key} style={{ textAlign: col.align || 'left' }}>
                      {typeof col.render === 'function'
                        ? col.render(row[col.key], row, idx)
                        : (row[col.key] != null ? String(row[col.key]) : '—')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ── Pagination Footer ── */}
      {totalPages > 1 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '10px 18px',
            borderTop: '1px solid #e5e7eb',
            background: '#f9fafb',
            fontSize: '12px',
            color: '#6b7280',
          }}
        >
          <div>
            Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> ({sortedData.length} total)
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="hrms-btn-sm btn-undo"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              style={{ padding: '4px 10px', fontSize: '11.5px', opacity: currentPage <= 1 ? 0.5 : 1 }}
            >
              Previous
            </button>
            <button
              type="button"
              className="hrms-btn-sm btn-undo"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              style={{ padding: '4px 10px', fontSize: '11.5px', opacity: currentPage >= totalPages ? 0.5 : 1 }}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
