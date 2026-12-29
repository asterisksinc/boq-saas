"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Coins, Mail, MessageSquare, PlusCircle, RefreshCw, Send } from "lucide-react";
import { AutomationDelivery, CreditsOverview, integrationsApi } from "@/lib/api/integrations";
import { getApiErrorMessage, isForbiddenError, isPaymentRequiredError } from "@/lib/api/client";
import { useOptionalAuth } from "@/components/AuthProvider";

interface CreditsAutomationsPanelProps {
    defaultChannel?: "email" | "whatsapp";
}

export default function CreditsAutomationsPanel({ defaultChannel = "whatsapp" }: CreditsAutomationsPanelProps) {
    const auth = useOptionalAuth();
    const isAdmin = auth?.role === "owner" || auth?.role === "admin";

    const [credits, setCredits] = useState<CreditsOverview | null>(null);
    const [deliveries, setDeliveries] = useState<AutomationDelivery[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Grant credits form (owner/admin only)
    const [grantAmount, setGrantAmount] = useState("100");
    const [grantDescription, setGrantDescription] = useState("Manual workspace credit top-up");
    const [granting, setGranting] = useState(false);

    // Send automation form
    const [channel, setChannel] = useState<"email" | "whatsapp">(defaultChannel);
    const [recipient, setRecipient] = useState("");
    const [subject, setSubject] = useState("");
    const [body, setBody] = useState("");
    const [sending, setSending] = useState(false);
    const [sendStatus, setSendStatus] = useState<{ type: "success" | "error" | "credits"; message: string } | null>(null);

    useEffect(() => {
        setChannel(defaultChannel);
    }, [defaultChannel]);

    const loadData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [creditsRes, deliveriesRes] = await Promise.all([
                integrationsApi.listCredits(),
                integrationsApi.listAutomationDeliveries(15),
            ]);
            setCredits(creditsRes);
            setDeliveries(deliveriesRes?.items || []);
        } catch (err) {
            if (!isForbiddenError(err)) {
                setError(getApiErrorMessage(err) || "Unable to load automation credits.");
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    const handleGrantCredits = async (e: React.FormEvent) => {
        e.preventDefault();
        const amount = Number.parseInt(grantAmount, 10);
        if (!Number.isInteger(amount) || amount <= 0) {
            setSendStatus({ type: "error", message: "Credit grant amount must be a positive whole number." });
            return;
        }
        setGranting(true);
        setSendStatus(null);
        try {
            const updated = await integrationsApi.grantCredits({
                amount,
                channel: "monthly",
                description: grantDescription.trim() || "Workspace credit grant",
            });
            setCredits(updated);
            setSendStatus({ type: "success", message: `Granted ${amount} automation credits.` });
        } catch (err) {
            setSendStatus({ type: "error", message: getApiErrorMessage(err) });
        } finally {
            setGranting(false);
        }
    };

    const handleSendAutomation = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!recipient.trim() || !body.trim()) {
            setSendStatus({ type: "error", message: "Recipient and message body are required." });
            return;
        }
        setSending(true);
        setSendStatus(null);
        try {
            const res = await integrationsApi.sendAutomation({
                channel,
                recipient: recipient.trim(),
                subject: channel === "email" ? subject.trim() || "BOQ Design Arena Update" : undefined,
                body: body.trim(),
                eventType: "manual",
            });
            setSendStatus({
                type: "success",
                message: `Automation sent via ${channel}. Remaining credits: ${res.remainingCredits ?? "updated"}.`,
            });
            setRecipient("");
            setSubject("");
            setBody("");
            await loadData();
        } catch (err) {
            if (isPaymentRequiredError(err)) {
                setSendStatus({
                    type: "credits",
                    message: "Insufficient automation credits (402). Please request a workspace admin to grant more credits before sending.",
                });
            } else {
                setSendStatus({ type: "error", message: getApiErrorMessage(err) });
            }
        } finally {
            setSending(false);
        }
    };

    return (
        <section
            style={{
                marginTop: 24,
                padding: 20,
                background: "var(--surface-1)",
                border: "1px solid var(--border-default)",
                borderRadius: 12,
                display: "flex",
                flexDirection: "column",
                gap: 18,
            }}
        >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div
                        style={{
                            width: 38,
                            height: 38,
                            borderRadius: 10,
                            background: "var(--info-bg)",
                            color: "var(--link)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <Coins size={20} />
                    </div>
                    <div>
                        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "var(--text-primary)" }}>
                            Automation Credits &amp; Message Deliveries
                        </h3>
                        <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-tertiary)" }}>
                            Available balance: <strong>{loading ? "..." : credits?.balance ?? 0}</strong> credits
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    className="intg-btn-retry"
                    onClick={() => void loadData()}
                    disabled={loading}
                >
                    <RefreshCw size={14} />
                    <span>Refresh</span>
                </button>
            </div>

            {error && (
                <div className="intg-error-banner" role="alert">
                    <AlertCircle size={18} />
                    <span>{error}</span>
                </div>
            )}

            {sendStatus && (
                <div
                    role="status"
                    style={{
                        padding: "10px 14px",
                        borderRadius: 8,
                        fontSize: 13,
                        background:
                            sendStatus.type === "success"
                                ? "var(--x-bg-ecfdf5)"
                                : sendStatus.type === "credits"
                                ? "var(--x-bg-fef3c7)"
                                : "var(--danger-bg)",
                        border:
                            sendStatus.type === "success"
                                ? "1px solid var(--x-border-a7f3d0)"
                                : sendStatus.type === "credits"
                                ? "1px solid var(--warning-border)"
                                : "1px solid var(--danger-border)",
                        color:
                            sendStatus.type === "success"
                                ? "var(--x-text-065f46)"
                                : sendStatus.type === "credits"
                                ? "var(--x-text-92400e)"
                                : "var(--x-text-991b1b)",
                    }}
                >
                    {sendStatus.message}
                </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
                <form
                    onSubmit={handleSendAutomation}
                    style={{
                        border: "1px solid var(--border-default)",
                        borderRadius: 10,
                        padding: 16,
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                        background: "var(--surface-2)",
                    }}
                >
                    <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: 6 }}>
                        {channel === "whatsapp" ? <MessageSquare size={16} /> : <Mail size={16} />}
                        Send Automation Message (1 credit)
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                        <select
                            className="intg-form-select"
                            value={channel}
                            onChange={(e) => setChannel(e.target.value as "email" | "whatsapp")}
                            style={{ width: 140 }}
                        >
                            <option value="whatsapp">WhatsApp</option>
                            <option value="email">Email (Gmail)</option>
                        </select>
                        <input
                            type="text"
                            className="intg-form-input"
                            placeholder={channel === "whatsapp" ? "+91 98765 43210" : "client@example.com"}
                            value={recipient}
                            onChange={(e) => setRecipient(e.target.value)}
                            required
                        />
                    </div>
                    {channel === "email" && (
                        <input
                            type="text"
                            className="intg-form-input"
                            placeholder="Email subject"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                        />
                    )}
                    <textarea
                        className="intg-form-input"
                        rows={2}
                        placeholder="Write update message..."
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        required
                    />
                    <button type="submit" className="intg-btn intg-btn-primary" disabled={sending}>
                        <Send size={14} />
                        <span>{sending ? "Sending..." : "Send Automation"}</span>
                    </button>
                </form>

                {isAdmin && (
                    <form
                        onSubmit={handleGrantCredits}
                        style={{
                            border: "1px solid var(--border-default)",
                            borderRadius: 10,
                            padding: 16,
                            display: "flex",
                            flexDirection: "column",
                            gap: 10,
                            background: "var(--surface-2)",
                        }}
                    >
                        <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: 6 }}>
                            <PlusCircle size={16} />
                            Grant Workspace Credits (Admin)
                        </div>
                        <input
                            type="number"
                            min={1}
                            className="intg-form-input"
                            placeholder="Credits amount"
                            value={grantAmount}
                            onChange={(e) => setGrantAmount(e.target.value)}
                            required
                        />
                        <input
                            type="text"
                            className="intg-form-input"
                            placeholder="Description / reason"
                            value={grantDescription}
                            onChange={(e) => setGrantDescription(e.target.value)}
                        />
                        <button type="submit" className="intg-btn intg-btn-primary" disabled={granting}>
                            <Coins size={14} />
                            <span>{granting ? "Granting..." : "Grant Credits"}</span>
                        </button>
                    </form>
                )}
            </div>

            {deliveries.length > 0 && (
                <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-body)", marginBottom: 8 }}>
                        Recent Automation Deliveries ({deliveries.length})
                    </div>
                    <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                            <thead>
                                <tr style={{ borderBottom: "1px solid var(--border-default)", color: "var(--text-tertiary)", textAlign: "left" }}>
                                    <th style={{ padding: "6px 8px" }}>Channel</th>
                                    <th style={{ padding: "6px 8px" }}>Recipient</th>
                                    <th style={{ padding: "6px 8px" }}>Status</th>
                                    <th style={{ padding: "6px 8px" }}>Credits</th>
                                    <th style={{ padding: "6px 8px" }}>Sent</th>
                                </tr>
                            </thead>
                            <tbody>
                                {deliveries.slice(0, 8).map((item) => (
                                    <tr key={item.id} style={{ borderBottom: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}>
                                        <td style={{ padding: "6px 8px", textTransform: "capitalize" }}>{item.channel}</td>
                                        <td style={{ padding: "6px 8px" }}>{item.recipient}</td>
                                        <td style={{ padding: "6px 8px", textTransform: "capitalize" }}>{item.status}</td>
                                        <td style={{ padding: "6px 8px" }}>{item.credits}</td>
                                        <td style={{ padding: "6px 8px", color: "var(--text-tertiary)" }}>
                                            {new Date(item.created_at).toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </section>
    );
}
