import React from 'react';
import { LayoutGrid, Table2, Search, X, SlidersHorizontal } from 'lucide-react';

export type CollectionViewPref = 'auto' | 'cards' | 'table';

export function resolveCollectionView(
  pref: CollectionViewPref,
  itemCount: number,
  cardThreshold = 4
): 'cards' | 'table' {
  if (pref === 'cards') return 'cards';
  if (pref === 'table') return 'table';
  return itemCount <= cardThreshold ? 'cards' : 'table';
}

export interface FilterOption {
  value: string;
  label: string;
}

interface AdaptiveCollectionBarProps {
  title: string;
  subtitle?: string;
  totalCount: number;
  filteredCount: number;
  viewPref: CollectionViewPref;
  resolvedView: 'cards' | 'table';
  onViewPrefChange: (pref: CollectionViewPref) => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  statusFilter?: string;
  onStatusFilterChange?: (val: string) => void;
  statusOptions?: FilterOption[];
  secondaryFilter?: string;
  onSecondaryFilterChange?: (val: string) => void;
  secondaryOptions?: FilterOption[];
  secondaryLabel?: string;
  onResetFilters?: () => void;
  hasActiveFilters?: boolean;
  headerRight?: React.ReactNode;
}

export const AdaptiveCollectionBar: React.FC<AdaptiveCollectionBarProps> = ({
  title,
  subtitle,
  totalCount,
  filteredCount,
  viewPref,
  resolvedView,
  onViewPrefChange,
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Search records...',
  statusFilter,
  onStatusFilterChange,
  statusOptions,
  secondaryFilter,
  onSecondaryFilterChange,
  secondaryOptions,
  secondaryLabel = 'Filter',
  onResetFilters,
  hasActiveFilters = false,
  headerRight,
}) => {
  return (
    <div className="px-4 sm:px-6 py-4 border-b border-[#E2E8F0] space-y-3.5 bg-white">
      {/* Row 1: Title + View Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h3 className="text-base font-bold text-[#0F294A]">{title}</h3>
            <span className="text-xs text-[#64748B] font-mono tabular-nums">
              {filteredCount === totalCount
                ? `${totalCount} ${totalCount === 1 ? 'record' : 'records'}`
                : `${filteredCount} of ${totalCount} records`}
              {' · '}
              {resolvedView === 'cards' ? 'Card View' : 'Table View'}
            </span>
          </div>
          {subtitle && <p className="text-xs text-[#475569] mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {headerRight}
          <div
            className="inline-flex items-center p-0.5 rounded-md bg-[#EEF2F6] border border-[#E2E8F0]"
            role="group"
            aria-label="Switch list layout"
          >
            <button
              type="button"
              onClick={() => onViewPrefChange('auto')}
              title="Auto: Card view for 4 or fewer records, Data Table for more"
              className={`min-h-[36px] px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                viewPref === 'auto'
                  ? 'bg-white text-[#0F294A] font-semibold shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Auto
            </button>
            <button
              type="button"
              onClick={() => onViewPrefChange('cards')}
              aria-label="Card view"
              className={`min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                viewPref === 'cards'
                  ? 'bg-white text-[#0F294A] font-semibold shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => onViewPrefChange('table')}
              aria-label="Table view"
              className={`min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                viewPref === 'table'
                  ? 'bg-white text-[#0F294A] font-semibold shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Search Input + Status / Secondary Filters */}
      <div className="flex flex-col md:flex-row md:items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full min-h-[42px] pl-9 pr-9 py-2 text-xs sm:text-sm rounded-md border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white focus:border-[#0F294A] focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {statusOptions && onStatusFilterChange && (
            <div className="relative inline-flex items-center flex-1 sm:flex-initial">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#64748B] absolute left-3 pointer-events-none" />
              <select
                value={statusFilter}
                onChange={(e) => onStatusFilterChange(e.target.value)}
                aria-label="Filter by status"
                className="w-full sm:w-auto min-h-[42px] pl-8 pr-7 py-2 text-xs font-medium text-[#0F172A] rounded-md border border-[#CBD5E1] bg-white focus:border-[#0F294A] focus:outline-none cursor-pointer"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {secondaryOptions && onSecondaryFilterChange && (
            <select
              value={secondaryFilter}
              onChange={(e) => onSecondaryFilterChange(e.target.value)}
              aria-label={secondaryLabel}
              className="w-full sm:w-auto min-h-[42px] px-3 py-2 text-xs font-medium text-[#0F172A] rounded-md border border-[#CBD5E1] bg-white focus:border-[#0F294A] focus:outline-none cursor-pointer"
            >
              {secondaryOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}

          {hasActiveFilters && onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="min-h-[42px] px-3 py-2 text-xs font-semibold text-[#C2571A] hover:bg-[#FFF7ED] border border-[#FED7AA] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
