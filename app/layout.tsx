// Stylesheets are loaded per area: app/workspace-styles.ts for the signed-in product, components/site/SiteShell.tsx for the public website.
import type { Metadata, Viewport } from "next";
import { AuthProvider } from "@/components/AuthProvider";
import { PermissionsProvider } from "@/components/PermissionsProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { DARK_ENABLED, THEME_HEAD_SCRIPT } from "@/lib/theme";
import Toaster from "@/components/ui/Toast";

export const metadata: Metadata = {
  title: "BOQ-SAAS",
  description: "From scope to BOQ to purchase order—built for commercial clarity.",
  icons: {
    icon: "/assets/boq-logo-small.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  ...(DARK_ENABLED ? { colorScheme: "light dark" as const } : {}),
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      {DARK_ENABLED && <head><script dangerouslySetInnerHTML={{ __html: THEME_HEAD_SCRIPT }} /></head>}
      <body><AuthProvider><ThemeProvider><PermissionsProvider>{children}</PermissionsProvider></ThemeProvider></AuthProvider><Toaster /></body>
    </html>
  );
}
