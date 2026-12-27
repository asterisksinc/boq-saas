// deprecated: use components/ui/Pagination
"use client";

import Pagination from "@/components/ui/Pagination";

interface MoodBoardPaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export default function MoodBoardPagination({ currentPage, totalItems, pageSize, onPageChange, onPageSizeChange }: MoodBoardPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  return (
    <Pagination
      currentPage={Math.min(Math.max(1, currentPage), totalPages)}
      total={totalItems}
      totalLabel="Total Moodboards"
      pageSize={pageSize}
      pageSizeOptions={[5, 10, 20, 50]}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
    />
  );
}
