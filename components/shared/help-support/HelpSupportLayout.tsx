"use client";

import React from "react";

export interface HelpSupportLayoutProps {
    rail: React.ReactNode;
    header: React.ReactNode;
    drawer?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}

export function HelpSupportLayout({
    rail,
    header,
    drawer,
    children,
    className = "",
}: HelpSupportLayoutProps) {
    return (
        <main className={`fig-dashboard boq-dashboard help-page ${className}`.trim()}>
            {/* Top gradient glow matching Figma Rectangle 14 */}
            <div className="help-gradient-glow" />
            <div className="fig-dashboard-glow" />
            {rail}

            <div className="fig-dashboard-main">
                {header}

                <section className="help-content">
                    {children}
                </section>
            </div>

            {drawer}
        </main>
    );
}

export default HelpSupportLayout;
