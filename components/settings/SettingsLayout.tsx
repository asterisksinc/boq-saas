"use client";

import React from "react";

export interface SettingsLayoutProps {
    rail: React.ReactNode;
    header: React.ReactNode;
    navigation: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}

export default function SettingsLayout({
    rail,
    header,
    navigation,
    children,
    className = "",
}: SettingsLayoutProps) {
    return (
        <main className={`fig-dashboard boq-dashboard settings-page ${className}`.trim()}>
            <div className="fig-dashboard-glow" />
            {rail}

            <div className="fig-dashboard-main">
                {header}

                <div className="settings-page-container">
                    {navigation}

                    <div className="settings-body-wrap">
                        {children}
                    </div>
                </div>
            </div>
        </main>
    );
}
