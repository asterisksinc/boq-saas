"use client";

import { Fragment, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { formatFullIndianCurrency } from "@/lib/domain/boq-data";

interface BoqPreviewModalProps {
    boqNumber: string;
    projectName: string;
    version: string;
    status: string;
    rooms: any[];
    dimensionsOf: (room: any) => string;
    totals: { subtotal: number; markupPercent: number; markup: number; taxPercent: number; tax: number; grandTotal: number };
    onClose: () => void;
}

function itemAmount(item: any): number {
    const saved = Number(item.amount);
    if (saved > 0) return saved;
    return (Number(item.quantity) || 0) * (Number(item.rate) || 0);
}

/** Items under each sub-category first, then the ones without a sub-category. */
function itemGroups(category: any): Array<{ name: string; items: any[] }> {
    const subcategories = category.subcategories || [];
    const groups = subcategories.map((sub: any) => ({ name: sub.name, items: sub.items || [] }));
    const loose = category.unassignedItems ?? (subcategories.length ? [] : category.items || []);
    return [...groups, { name: "", items: loose }].filter((group) => group.items.length > 0);
}

/** Figma #93: shows the BOQ already loaded on the page. Read only: it sends no requests and saves nothing. */
export default function BoqPreviewModal({ boqNumber, projectName, version, status, rooms, dimensionsOf, totals, onClose }: BoqPreviewModalProps) {
    const closeRef = useRef<HTMLButtonElement>(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    useEffect(() => {
        const opener = document.activeElement as HTMLElement | null;
        closeRef.current?.focus();
        const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onCloseRef.current(); };
        document.addEventListener("keydown", onKey);
        return () => { document.removeEventListener("keydown", onKey); opener?.focus(); };
    }, []);

    return createPortal(
        <div className="boq-modal-backdrop" onClick={onClose}>
            <div className="boq-preview-modal" role="dialog" aria-modal="true" aria-labelledby="boq-preview-title" onClick={(e) => e.stopPropagation()}>
                <div className="boq-version-history-header">
                    <div>
                        <h3 id="boq-preview-title">{boqNumber}</h3>
                        <p>{[projectName, version, status].filter(Boolean).join(" · ")}</p>
                    </div>
                    <button ref={closeRef} type="button" className="boq-preview-close" aria-label="Close preview" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="boq-preview-body" tabIndex={0} role="region" aria-label="BOQ preview">
                    {rooms.length === 0 && <p className="boq-preview-empty">No rooms in this BOQ yet.</p>}
                    {rooms.map((room) => {
                        const dimensions = dimensionsOf(room);
                        const categories = (room.categories || []).map((category: any) => ({ category, groups: itemGroups(category) })).filter((c: any) => c.groups.length > 0);
                        return (
                            <section key={room.id} className="boq-preview-room">
                                <h4>
                                    {room.name}
                                    {dimensions && <span>{dimensions}</span>}
                                </h4>
                                {categories.length === 0 ? <p className="boq-preview-empty">No items in this room yet.</p> : (
                                    <table>
                                        <thead>
                                            <tr><th>Item</th><th>Spec</th><th>Unit</th><th className="num">Qty</th><th className="num">Rate</th><th className="num">Amount</th></tr>
                                        </thead>
                                        <tbody>
                                            {categories.map(({ category, groups }: any) => (
                                                <Fragment key={category.id}>
                                                    <tr className="boq-preview-category"><td colSpan={6}>{category.name}</td></tr>
                                                    {groups.map((group: any, index: number) => (
                                                        <Fragment key={index}>
                                                            {group.name && <tr className="boq-preview-subcategory"><td colSpan={6}>{group.name}</td></tr>}
                                                            {group.items.map((item: any) => (
                                                                <tr key={item.id}>
                                                                    <td>{item.name}</td>
                                                                    <td>{item.description || "-"}</td>
                                                                    <td>{item.unit || "-"}</td>
                                                                    <td className="num">{Number(item.quantity) || 0}</td>
                                                                    <td className="num">{formatFullIndianCurrency(Number(item.rate) || 0)}</td>
                                                                    <td className="num">{formatFullIndianCurrency(itemAmount(item))}</td>
                                                                </tr>
                                                            ))}
                                                        </Fragment>
                                                    ))}
                                                </Fragment>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </section>
                        );
                    })}
                    <dl className="boq-preview-totals">
                        <div><dt>Subtotal</dt><dd>{formatFullIndianCurrency(totals.subtotal)}</dd></div>
                        <div><dt>Markup ({totals.markupPercent}%)</dt><dd>{formatFullIndianCurrency(totals.markup)}</dd></div>
                        <div><dt>GST ({totals.taxPercent}%)</dt><dd>{formatFullIndianCurrency(totals.tax, true)}</dd></div>
                        <div className="grand"><dt>Grand Total</dt><dd>{formatFullIndianCurrency(totals.grandTotal, true)}</dd></div>
                    </dl>
                </div>
            </div>
        </div>,
        document.body,
    );
}
