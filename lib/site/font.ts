import localFont from "next/font/local";

/** Urbanist, self-hosted for the public website (variable weight, Latin). next/font preloads it and adds a metric-matched fallback, so text does not shift. */
export const siteFont = localFont({
  src: "../../app/fonts/urbanist-latin.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--rv-font",
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Arial", "sans-serif"],
});
