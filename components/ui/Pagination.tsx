"use client";

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./Pagination.module.css";

interface PaginationProps {
    currentPage: number;
    pageSize: number;
    total: number;
    /** Text before the count, e.g. "Total Leads". */
    totalLabel: string;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (size: number) => void;
    pageSizeOptions?: number[];
    /** Defaults to total / pageSize. */
    totalPages?: number;
}

/** 1 2 3 4 … 9, with the current page always in view. */
function pageNumbers(current: number, pages: number): (number | "...")[] {
    if (pages <= 5) return Array.from({ length: pages }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, 4, "...", pages];
    if (current >= pages - 2) return [1, "...", pages - 3, pages - 2, pages - 1, pages];
    return [1, "...", current - 1, current, current + 1, "...", pages];
}

export default function Pagination({
    currentPage, pageSize, total, totalLabel, onPageChange, onPageSizeChange,
    pageSizeOptions = [10, 20, 50, 100], totalPages,
}: PaginationProps) {
    const pages = totalPages ?? Math.max(1, Math.ceil(total / pageSize));

    return (
        <div className={styles.bar} aria-label="Pagination" data-pagination="">
            <div className={styles.total}>
                {totalLabel}: <span>{total}</span>
            </div>

            {pages > 1 ? (
                <div className={styles.pages}>
                    <button type="button" className={styles.page} aria-label="Previous page" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>
                        <ChevronLeft size={16} />
                    </button>
                    {pageNumbers(currentPage, pages).map((p, i) => p === "..." ? (
                        <span key={`gap-${i}`} className={styles.gap}>...</span>
                    ) : (
                        <button key={p} type="button" className={`${styles.page}${p === currentPage ? ` ${styles.current}` : ""}`} aria-label={`Page ${p}`} aria-current={p === currentPage ? "page" : undefined} onClick={() => onPageChange(p)}>
                            {p}
                        </button>
                    ))}
                    <button type="button" className={styles.page} aria-label="Next page" disabled={currentPage >= pages} onClick={() => onPageChange(currentPage + 1)}>
                        <ChevronRight size={16} />
                    </button>
                </div>
            ) : (
                <div className={styles.spacer} />
            )}

            {onPageSizeChange && (
                <label className={styles.size}>
                    <span>Show per Page:</span>
                    <span className={styles.selectBox}>
                        <select className={styles.select} value={pageSize} aria-label="Items per page" onChange={(e) => onPageSizeChange(Number(e.target.value))}>
                            {pageSizeOptions.map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                        <ChevronDown size={14} className={styles.arrow} aria-hidden="true" />
                    </span>
                </label>
            )}
        </div>
    );
}
