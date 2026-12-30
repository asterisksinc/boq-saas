import { LegalPage, legalMeta } from "@/components/LegalPage";

export const metadata = legalMeta("data-processing");

export default function DataProcessingPage() {
  return <LegalPage slug="data-processing" />;
}
