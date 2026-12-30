import { LegalPage, legalMeta } from "@/components/LegalPage";

export const metadata = legalMeta("privacy-policy");

export default function PrivacyPolicyPage() {
  return <LegalPage slug="privacy-policy" />;
}
