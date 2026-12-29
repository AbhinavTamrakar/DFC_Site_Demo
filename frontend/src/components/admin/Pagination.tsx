"use client";

interface PaginationProps {
  page: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, totalItems, pageSize = 10, onPageChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between border-t border-neutral-800 px-5 py-3 text-xs text-neutral-400">
      <span>
        Page {page} of {totalPages} ({totalItems} items)
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded border border-neutral-700 px-3 py-1 text-neutral-200 disabled:opacity-40 hover:bg-neutral-800 cursor-pointer"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded border border-neutral-700 px-3 py-1 text-neutral-200 disabled:opacity-40 hover:bg-neutral-800 cursor-pointer"
        >
          Next
        </button>
      </div>
    </div>
  );
}
