// deprecated: use components/ui/Pagination
"use client";

import BasePagination from "@/components/ui/Pagination";

interface Props {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    onPageChange: (page: number) => void;
    onItemsPerPageChange?: (perPage: number) => void;
    totalLabel?: string;
}

export default function Pagination({
    currentPage, totalPages, totalItems, itemsPerPage, onPageChange, onItemsPerPageChange, totalLabel = "Total Leads",
}: Props) {
    if (totalItems === 0) return null;

    return (
        <BasePagination
            currentPage={currentPage}
            totalPages={Math.max(1, totalPages || 1)}
            total={totalItems}
            totalLabel={totalLabel}
            pageSize={itemsPerPage}
            pageSizeOptions={[10, 25, 50]}
            onPageChange={onPageChange}
            onPageSizeChange={(size) => onItemsPerPageChange?.(size)}
        />
    );
}
