import type { Metadata } from "next";
import ModulePageView from "@/components/home/ModulePageView";
import { MODULE_PAGES } from "@/lib/marketing/modules";
import "../../home.css";
import "../../connect/connect.css";
import "../../module-page.css";

const page = MODULE_PAGES["mood-boards"];

export const metadata: Metadata = { title: page.meta.title, description: page.meta.description };

export default function Page() {
  return <ModulePageView page={page} />;
}
