import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
import { ResourcePage } from "@/components/home/ResourceBlocks";
import { BoqTemplateGrid } from "@/components/home/ResourceFilters";
import { BOQ_TEMPLATES, BOQ_TEMPLATE_TYPES } from "@/lib/marketing/resources";
import "../module-page.css";
import "../resources.css";

export const metadata: Metadata = pageMeta({
  path: "/boq-templates",
  title: "BOQ Templates | RYVO",
  description: "Room-wise BOQ templates for apartments, villas, kitchens, wardrobes, offices and retail stores. Start every estimate from a proven structure.",
});

export default function BoqTemplatesPage() {
  return (
    <ResourcePage
      tag="BOQ Templates"
      title="Start every estimate from a proven structure."
      text="Room-wise BOQ templates for homes, kitchens and commercial fit-outs. Pick one, add your rates, and send a clear estimate in minutes."
    >
      <section className="mp-section rv-container rs-first">
        <BoqTemplateGrid templates={BOQ_TEMPLATES.map(({ icon: Icon, ...template }) => ({ ...template, icon: <Icon /> }))} types={BOQ_TEMPLATE_TYPES} />
      </section>
      <section className="mp-section rv-container">
        <div className="rs-note">
          <h2>Templates come with structure, not prices.</h2>
          <p>
            Rates vary by city, vendor and finish, so every template uses your own costing library. Pick a template in RYVO and each line pulls your rate
            automatically. Want to bring your existing BOQs? Use our <a href="/features/excel-import">Excel import</a>.
          </p>
        </div>
      </section>
    </ResourcePage>
  );
}
