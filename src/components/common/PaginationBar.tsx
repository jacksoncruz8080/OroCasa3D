import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  itemLabelSingular: string;
  itemLabelPlural: string;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  pageSizeOptions?: number[];
}

function buildPageList(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) {
    pages.push('ellipsis');
  }
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < total - 1) {
    pages.push('ellipsis');
  }
  pages.push(total);
  return pages;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  page,
  totalPages,
  totalItems,
  pageSize,
  itemLabelSingular,
  itemLabelPlural,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [12, 24, 48],
}) => {
  if (totalItems === 0) return null;

  const safeTotalPages = Math.max(1, totalPages);
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, page * pageSize);
  const pages = buildPageList(page, safeTotalPages);

  return (
    <div className="bg-white border border-[#D9D1C5]/60 rounded px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-[#5A5752] shadow-2xs">
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
        <span>
          Mostrando{' '}
          <strong className="text-[#242424] font-semibold">
            {startItem}–{endItem}
          </strong>{' '}
          de <strong className="text-[#242424] font-semibold">{totalItems}</strong>{' '}
          {totalItems === 1 ? itemLabelSingular : itemLabelPlural}
        </span>

        {onPageSizeChange && totalItems > pageSizeOptions[0] && (
          <label className="flex items-center gap-1.5 text-xs text-[#5A5752]">
            <span>Por página:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="px-2 py-1 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs text-[#242424] focus:outline-none focus:border-[#A58A60] cursor-pointer"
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

      {safeTotalPages > 1 && (
        <nav aria-label="Paginação" className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="px-2.5 py-1.5 rounded border border-[#D9D1C5] bg-[#F7F6F2] hover:border-[#242424] text-[#242424] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer"
            aria-label="Página anterior"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Anterior</span>
          </button>

          <div className="flex items-center gap-1">
            {pages.map((entry, idx) =>
              entry === 'ellipsis' ? (
                <span key={`ellipsis-${idx}`} className="px-1.5 text-[#5A5752] select-none">
                  …
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  onClick={() => onPageChange(entry)}
                  aria-current={entry === page ? 'page' : undefined}
                  className={`min-w-[32px] h-8 px-2 rounded text-xs font-medium transition-colors cursor-pointer ${
                    entry === page
                      ? 'bg-[#242424] text-white border border-[#242424]'
                      : 'bg-white text-[#242424] border border-[#D9D1C5]/80 hover:border-[#A58A60] hover:bg-[#F7F6F2]'
                  }`}
                >
                  {entry}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            disabled={page >= safeTotalPages}
            onClick={() => onPageChange(page + 1)}
            className="px-2.5 py-1.5 rounded border border-[#D9D1C5] bg-[#F7F6F2] hover:border-[#242424] text-[#242424] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer"
            aria-label="Próxima página"
          >
            <span className="hidden sm:inline">Próxima</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </nav>
      )}
    </div>
  );
};
