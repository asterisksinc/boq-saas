import { LegalPage, legalMeta } from "@/components/LegalPage";

export const metadata = legalMeta("acceptable-use-policy");

export default function AcceptableUsePolicyPage() {
  return <LegalPage slug="acceptable-use-policy" />;
}
