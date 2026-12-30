import { LegalPage, legalMeta } from "@/components/LegalPage";

export const metadata = legalMeta("cookie-policy");

export default function CookiePolicyPage() {
  return <LegalPage slug="cookie-policy" />;
}
