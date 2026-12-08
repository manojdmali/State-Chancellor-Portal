import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
  itemLabel?: string;
}

function getPageItems(safePage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const items: Array<number | 'ellipsis'> = [1];
  const left = Math.max(2, safePage - 1);
  const right = Math.min(totalPages - 1, safePage + 1);

  if (left > 2) items.push('ellipsis');
  for (let p = left; p <= right; p += 1) {
    items.push(p);
  }
  if (right < totalPages - 1) items.push('ellipsis');
  items.push(totalPages);
  return items;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  itemLabel = 'records',
}) => {
  if (totalItems === 0) return null;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize && !onPageSizeChange) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);
  const pageItems = getPageItems(safePage, totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC] text-xs">
      <div className="flex flex-wrap items-center gap-3">
        <div className="text-[#475569] font-mono tabular-nums whitespace-nowrap">
          Showing <span className="font-semibold text-[#0F172A]">{start}–{end}</span> of{' '}
          <span className="font-semibold text-[#0F172A]">{totalItems}</span> {itemLabel}
        </div>
        {onPageSizeChange && pageSizeOptions && pageSizeOptions.length > 0 && (
          <label className="inline-flex items-center gap-1.5 text-[#475569]">
            <span className="whitespace-nowrap">Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                onPageSizeChange(Number(e.target.value));
                onPageChange(1);
              }}
              aria-label="Rows per page"
              className="min-h-[34px] rounded border border-[#CBD5E1] bg-white px-2 py-1 text-xs font-mono font-semibold text-[#0F294A] cursor-pointer"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#CBD5E1] bg-white text-[#0F294A] font-medium hover:bg-[#EEF4FA] disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>

          {/* Compact mobile indicator */}
          <span className="sm:hidden px-2 font-mono tabular-nums text-[#0F172A] font-semibold whitespace-nowrap">
            {safePage} / {totalPages}
          </span>

          {/* Numbered page jumps on sm+ */}
          <div className="hidden sm:flex items-center gap-1">
            {pageItems.map((item, idx) =>
              item === 'ellipsis' ? (
                <span key={`e-${idx}`} className="px-1.5 text-[#64748B] select-none">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-current={item === safePage ? 'page' : undefined}
                  className={`min-h-[38px] min-w-[36px] px-2 py-1.5 rounded border font-mono tabular-nums font-semibold transition-colors cursor-pointer ${
                    item === safePage
                      ? 'bg-[#0F294A] text-white border-[#0F294A]'
                      : 'bg-white text-[#0F294A] border-[#CBD5E1] hover:bg-[#EEF4FA]'
                  }`}
                >
                  {item}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#CBD5E1] bg-white text-[#0F294A] font-medium hover:bg-[#EEF4FA] disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
