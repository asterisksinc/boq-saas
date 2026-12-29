"use client";

import { formatMoney } from "@/lib/costing-format";

interface PipelineTypeItem {
    type: string;
    projects?: number;
    value?: number;
}

interface PipelineByTypeBarsProps {
    data: PipelineTypeItem[];
    currency?: string;
}

const TYPE_COLORS: Record<string, string> = {
    residential: "var(--link)",
    commercial: "var(--x-text-ff0000)",
    retail: "var(--x-text-000000)",
    hospitality: "var(--x-text-11aae3)",
    studio: "var(--x-text-6b82ec)",
    industrial: "var(--x-text-f59e0b)",
    other: "var(--text-muted)",
};

const FALLBACK_PALETTE = ["var(--link)", "var(--x-text-ff0000)", "var(--x-text-000000)", "var(--x-text-11aae3)", "var(--x-text-6b82ec)", "var(--x-text-f59e0b)", "var(--x-text-10b981)", "var(--x-text-8b5cf6)"];

export default function PipelineByTypeBars({ data, currency = "INR" }: PipelineByTypeBarsProps) {
    if (!data || data.length === 0) {
        return (
            <div className="rep-card-outer">
                <div className="rep-card-header">
                    <h3 className="rep-card-title">Pipeline by Type</h3>
                </div>
                <div className="rep-inner-card" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <div style={{ color: "var(--text-tertiary)", fontSize: "14px" }}>No pipeline breakdown recorded for this period.</div>
                </div>
            </div>
        );
    }

    const getColor = (type: string, index: number) => {
        const key = type.toLowerCase().trim();
        return TYPE_COLORS[key] || FALLBACK_PALETTE[index % FALLBACK_PALETTE.length];
    };

    // Calculate max value or project count to scale the 10 segments
    const maxValue = Math.max(...data.map((d) => Number(d.value || 0)), 1);

    return (
        <div className="rep-card-outer">
            <div className="rep-card-header">
                <h3 className="rep-card-title">Pipeline by Type</h3>
            </div>

            <div className="rep-inner-card" style={{ padding: "20px" }}>
                <div className="rep-pipeline-bars-container">
                    {data.map((item, index) => {
                        const count = Number(item.projects || 0);
                        const val = Number(item.value || 0);
                        const color = getColor(item.type, index);

                        // Number of filled segments out of 10
                        const filledCount = Math.max(1, Math.min(10, Math.round((val / maxValue) * 10)));

                        return (
                            <div key={item.type} className="rep-pipe-item">
                                <div className="rep-pipe-header">
                                    <span className="rep-pipe-name">{item.type}</span>
                                    <div className="rep-pipe-metrics">
                                        <span className="rep-pipe-val">{formatMoney(val)}</span>
                                        <span>•</span>
                                        <span>{count} Proj.</span>
                                    </div>
                                </div>

                                {/* 10 Segmented Bar matching Figma Rectangle 83..92 */}
                                <div className="rep-segmented-bar">
                                    {Array.from({ length: 10 }, (_, segIdx) => (
                                        <div
                                            key={segIdx}
                                            className="rep-segment"
                                            style={{
                                                background: segIdx < filledCount ? color : "var(--surface-3)",
                                            }}
                                        />
                                    ))}
                                </div>

                                {index < data.length - 1 && <div className="rep-pipe-divider" />}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
