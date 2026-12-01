"use client";

import { useState } from "react";

interface GoogleAuthButtonProps {
    source: "login" | "signup";
}

export default function GoogleAuthButton({ source }: GoogleAuthButtonProps) {
    const [isRedirecting, setIsRedirecting] = useState(false);

    const startGoogleAuth = () => {
        setIsRedirecting(true);

        const currentParams = new URLSearchParams(window.location.search);
        const requestedNext = currentParams.get("next");
        const params = new URLSearchParams({ source });
        if (requestedNext?.startsWith("/") && !requestedNext.startsWith("//")) {
            params.set("next", requestedNext);
        }

        window.location.assign(`/api/v1/auth/oauth/google?${params.toString()}`);
    };

    return (
        <>
            <button
                type="button"
                className="secondary-button google-button"
                onClick={startGoogleAuth}
                disabled={isRedirecting}
                aria-busy={isRedirecting}
            >
                {isRedirecting ? "Connecting to Google..." : source === "signup" ? "Sign up with Google" : "Sign in with Google"}
            </button>
        </>
    );
}
