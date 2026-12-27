// deprecated: use components/ui/Pagination
"use client";

import Pagination from "@/components/ui/Pagination";

interface CostingPaginationProps {
  total?: number;
  totalItems?: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  label?: string;
  pageSizeOptions?: number[];
  totalPages?: number;
}

export default function CostingPagination({ total, totalItems, label = "Items", ...rest }: CostingPaginationProps) {
  return <Pagination {...rest} total={total ?? totalItems ?? 0} totalLabel={`Total ${label}`} />;
}
