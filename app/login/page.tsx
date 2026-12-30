"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import GoogleAuthButton from "@/components/auth/GoogleAuthButton";
import { useOptionalAuth } from "@/components/AuthProvider";
import { getApiErrorMessage, getOnboardingState, getUserPreferences, login } from "@/lib/api/auth";
import { getFieldError } from "@/lib/api/client";

export default function LoginPage() {
    const router = useRouter();
    const auth = useOptionalAuth();
    const [mode, setMode] = useState<"password" | "otp">("password");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [otp, setOtp] = useState("");
    const [otpRequested, setOtpRequested] = useState(false);
    const [remember, setRemember] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string; otp?: string }>({});
    const [notice, setNotice] = useState("");

    useEffect(() => {
        if (new URLSearchParams(window.location.search).get("authError") === "google") {
            setError("Google sign-in could not be completed. Please try again.");
        }
    }, []);

    const routeAfterAuth = async (role?: string | null) => {
        await auth?.refreshAuth().catch(() => null);
        const requestedNext = new URLSearchParams(window.location.search).get("next");
        const nextPath = requestedNext && requestedNext.startsWith("/") ? requestedNext : null;
        if (role === "client") {
            router.push(nextPath?.startsWith("/client/") ? nextPath : "/client/dashboard");
            return;
        }
        if (role === "platform_admin") {
            router.push(nextPath?.startsWith("/admin") ? nextPath : "/admin");
            return;
        }
        const onboarding = await getOnboardingState().catch(() => null);
        const isComplete = onboarding?.isCompleted || onboarding?.status === "completed";
        if (!isComplete) {
            router.push("/onboarding");
            return;
        }
        const userPref = await getUserPreferences().catch(() => null);
        const landing = userPref?.landingPage || userPref?.landing_page || "dashboard";
        const target = nextPath || (landing.startsWith("/") ? landing : `/${landing.toLowerCase()}`);
        router.push(target);
    };

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");
        setNotice("");
        setFieldErrors({});
        setIsSubmitting(true);

        try {
            if (mode === "otp") {
                if (!otpRequested) {
                    const res = await login({ email: email.trim() });
                    setOtpRequested(true);
                    setNotice(res.message || "A 6-digit login code has been sent to your email.");
                    return;
                }
                const response = await login({ email: email.trim(), otp: otp.trim() });
                if (response.user?.role === "client") {
                    await routeAfterAuth("client");
                    return;
                }
                await routeAfterAuth(response.user?.role);
                return;
            }

            const response = await login({ email: email.trim(), password });
            if (!response.otpRequired) {
                if (response.user?.role === "client") {
                    await routeAfterAuth("client");
                    return;
                }
                await routeAfterAuth(response.user?.role);
                return;
            }

            const params = new URLSearchParams({ flow: "login", email: email.trim() });
            const next = new URLSearchParams(window.location.search).get("next");
            if (next) params.set("next", next);
            router.push(`/verify-email?${params.toString()}`);
        } catch (requestError) {
            const message = getApiErrorMessage(requestError);
            setFieldErrors({
                email: getFieldError(requestError, "email"),
                password: getFieldError(requestError, "password"),
                otp: getFieldError(requestError, "otp"),
            });
            setError(/invalid email or password/i.test(message) ? "Incorrect username or password. Please try again." : message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AuthLayout
            title="Welcome to BOQ"
            subtitle="Sign in to your account to continue"
            footer={
                <div className="auth-footer-inline">
                    <span>2026 BOQ. All Rights Reserved.</span>
                    <span>Privacy Policy</span>
                    <span>Terms of Service</span>
                </div>
            }
        >
            <form className={`auth-form ${error ? "auth-form--error" : ""}`} onSubmit={onSubmit} noValidate>
                <div className="auth-row-between" style={{ marginBottom: 4 }}>
                    <button
                        type="button"
                        className={`auth-link small-link${mode === "password" ? " font-semibold" : ""}`}
                        onClick={() => {
                            setMode("password");
                            setError("");
                            setNotice("");
                            setFieldErrors({});
                        }}
                    >
                        Password Sign In
                    </button>
                    <button
                        type="button"
                        className={`auth-link small-link${mode === "otp" ? " font-semibold" : ""}`}
                        onClick={() => {
                            setMode("otp");
                            setOtpRequested(false);
                            setOtp("");
                            setError("");
                            setNotice("");
                            setFieldErrors({});
                        }}
                    >
                        Sign In with Email OTP
                    </button>
                </div>

                {error ? <p className="error-banner" role="alert"><span className="error-banner-icon" aria-hidden="true">!</span>{error}</p> : null}
                {notice ? <p className="auth-inline-notice" role="status" style={{ fontSize: 13, color: "var(--success-solid)", marginBottom: 8 }}>{notice}</p> : null}

                <label className="field">
                    <span>Email Address <em>*</em></span>
                    <input
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="john.doe@example.com"
                        required
                        autoComplete="email"
                        aria-invalid={Boolean(fieldErrors.email)}
                    />
                    {fieldErrors.email ? <small className="field-error" style={{ color: "var(--danger-solid)" }}>{fieldErrors.email}</small> : null}
                </label>

                {mode === "password" ? (
                    <label className="field">
                        <span>Password <em>*</em></span>
                        <div className="auth-password-control">
                            <input
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                placeholder="ex. **********"
                                required
                                autoComplete="current-password"
                                aria-invalid={Boolean(fieldErrors.password)}
                            />
                            <button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
                                <img src="/assets/password-visibility.svg" alt="" aria-hidden="true" />
                            </button>
                        </div>
                        {fieldErrors.password ? <small className="field-error" style={{ color: "var(--danger-solid)" }}>{fieldErrors.password}</small> : null}
                    </label>
                ) : otpRequested ? (
                    <label className="field">
                        <span>6-Digit Login Code <em>*</em></span>
                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={otp}
                            onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                            placeholder="Enter 6-digit OTP"
                            required
                            autoComplete="one-time-code"
                            aria-invalid={Boolean(fieldErrors.otp)}
                        />
                        {fieldErrors.otp ? <small className="field-error" style={{ color: "var(--danger-solid)" }}>{fieldErrors.otp}</small> : null}
                    </label>
                ) : null}

                <div className="auth-row-between">
                    <label className="checkbox-row">
                        <input type="checkbox" checked={remember} onChange={() => setRemember((value) => !value)} />
                        <span>Remember Me</span>
                    </label>
                    <Link href="/forgot-password" className="auth-link small-link">Forgot Password?</Link>
                </div>

                <button
                    className="primary-button"
                    type="submit"
                    disabled={isSubmitting || !email || (mode === "password" ? !password : otpRequested && otp.length !== 6)}
                >
                    {isSubmitting
                        ? "Signing In"
                        : mode === "otp"
                        ? otpRequested
                            ? "Verify & Sign In"
                            : "Send 6-Digit OTP"
                        : "Sign In"}
                </button>

                <div className="auth-divider"><span>Or Continue With</span></div>

                <GoogleAuthButton source="login" />

                <p className="auth-signup-text">
                    Don&apos;t have an account? <Link href="/register" className="auth-link">Get Started</Link>
                </p>
            </form>
        </AuthLayout>
    );
}
