import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
import ModulePageView from "@/components/home/ModulePageView";
import { MODULE_PAGES } from "@/lib/marketing/modules";
import "../connect/connect.css";
import "../module-page.css";

const page = MODULE_PAGES["vendor-marketplace"];

export const metadata: Metadata = pageMeta({ path: page.path, ...page.meta });

export default function Page() {
  return <ModulePageView page={page} />;
}
