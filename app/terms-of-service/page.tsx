import { LegalPage, legalMeta } from "@/components/LegalPage";

export const metadata = legalMeta("terms-of-service");

export default function TermsOfServicePage() {
  return <LegalPage slug="terms-of-service" />;
}
