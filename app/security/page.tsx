import { LegalPage, legalMeta } from "@/components/LegalPage";

export const metadata = legalMeta("security");

export default function SecurityPage() {
  return <LegalPage slug="security" />;
}
