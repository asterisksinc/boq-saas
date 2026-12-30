import { LegalPage, legalMeta } from "@/components/LegalPage";

export const metadata = legalMeta("refund-policy");

export default function RefundPolicyPage() {
  return <LegalPage slug="refund-policy" />;
}
