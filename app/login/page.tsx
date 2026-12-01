"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import GoogleAuthButton from "@/components/auth/GoogleAuthButton";
import { getApiErrorMessage, getOnboardingState, getUserPreferences, login } from "@/lib/api/auth";

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [remember, setRemember] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (new URLSearchParams(window.location.search).get("authError") === "google") {
            setError("Google sign-in could not be completed. Please try again.");
        }
    }, []);

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");
        setIsSubmitting(true);

        try {
            const response = await login({ email: email.trim(), password });
            if (!response.otpRequired) {
                const requestedNext = new URLSearchParams(window.location.search).get("next");
                const nextPath = requestedNext && requestedNext.startsWith("/") ? requestedNext : null;
                if (response.user?.role === "client") {
                    router.push(nextPath?.startsWith("/client/") ? nextPath : "/client/dashboard");
                    return;
                }

                if (response.user?.role === "admin" || response.user?.role === "platform_admin") {
                    router.push(nextPath?.startsWith("/admin") ? nextPath : "/admin");
                    return;
                }

                // Check onboarding status for regular user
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
                return;
            }

            const params = new URLSearchParams({ flow: "login", email: email.trim() });
            const next = new URLSearchParams(window.location.search).get("next");
            if (next) params.set("next", next);
            router.push(`/verify-email?${params.toString()}`);
        } catch (requestError) {
            const message = getApiErrorMessage(requestError);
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
                {error ? <p className="error-banner" role="alert"><span className="error-banner-icon" aria-hidden="true">!</span>{error}</p> : null}

                <label className="field">
                    <span>Email Address <em>*</em></span>
                    <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="john.doe@example.com" required autoComplete="email" />
                </label>

                <label className="field">
                    <span>Password <em>*</em></span>
                    <div className="auth-password-control">
                        <input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="ex. **********" required autoComplete="current-password" />
                        <button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
                            <img src="/assets/password-visibility.svg" alt="" aria-hidden="true" />
                        </button>
                    </div>
                </label>

                <div className="auth-row-between">
                    <label className="checkbox-row">
                        <input type="checkbox" checked={remember} onChange={() => setRemember((value) => !value)} />
                        <span>Remember Me</span>
                    </label>
                    <Link href="/forgot-password" className="auth-link small-link">Forgot Password?</Link>
                </div>

                <button className="primary-button" type="submit" disabled={isSubmitting || !email || !password}>
                    {isSubmitting ? "Signing In" : "Sign In"}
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
