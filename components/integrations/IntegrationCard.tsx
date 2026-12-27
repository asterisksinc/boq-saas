"use client";

import { ChevronRight, Loader2 } from "lucide-react";
import { IntegrationDefinition, Integration, IntegrationProvider } from "@/lib/integrations/types";

interface Props {
    definition: IntegrationDefinition;
    integration?: Integration;
    onConnect: (provider: IntegrationProvider) => void;
    onDisconnect: (integrationId: string, name: string) => void;
    onClick: () => void;
    actionLoading?: boolean;
    disabled?: boolean;
}

export default function IntegrationCard({
    definition,
    integration,
    onConnect,
    onDisconnect,
    onClick,
    actionLoading = false,
    disabled = false,
}: Props) {
    const isConnected = integration?.status === "connected";
    const status = integration?.status || "not_connected";

    const getStatusText = () => {
        switch (status) {
            case "connected":
                return "Connected";
            case "paused":
                return "Paused";
            case "connecting":
                return "Connecting...";
            case "error":
                return "Error";
            default:
                return "Not Connected";
        }
    };

    const handleActionClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (disabled || actionLoading) return;

        if (isConnected && integration?.id) {
            onDisconnect(integration.id, definition.title);
        } else {
            onConnect(definition.provider);
        }
    };

    return (
        <div
            className="intg-card"
            onClick={onClick}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onClick();
                }
            }}
        >
            <div className="intg-card-top">
                <div className="intg-card-header">
                    <div className="intg-card-header-left">
                        <div className="intg-icon-wrapper">
                            <img src={definition.iconPath} alt="" aria-hidden="true" />
                        </div>
                        <div className="intg-card-title-col">
                            <h3 className="intg-card-title">{definition.title}</h3>
                            <div className={`intg-status-indicator intg-status-${status}`}>
                                <span className="intg-status-dot" />
                                <span className="intg-status-label">{getStatusText()}</span>
                            </div>
                        </div>
                    </div>

                    {/* Figma #166: the chevron opens the card, as clicking anywhere on it does */}
                    <ChevronRight className="intg-card-chevron" size={24} aria-hidden="true" />
                </div>

                <p className="intg-card-desc">{definition.description}</p>
            </div>

            <div className="intg-card-footer">
                <button
                    type="button"
                    className={`intg-btn ${isConnected ? "intg-btn-disconnect" : "intg-btn-connect"}`}
                    onClick={handleActionClick}
                    disabled={disabled || actionLoading}
                    title={disabled ? "Only owners and admins can manage integrations." : undefined}
                >
                    {actionLoading ? (
                        <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>{isConnected ? "Disconnecting..." : "Connecting..."}</span>
                        </>
                    ) : isConnected ? (
                        "Disconnect"
                    ) : (
                        "Connect"
                    )}
                </button>
            </div>
        </div>
    );
}
