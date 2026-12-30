import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
import { ArrowRight } from "lucide-react";
import { ResourcePage } from "@/components/home/ResourceBlocks";
import { COSTING_TEMPLATES } from "@/lib/marketing/resources";
import "../module-page.css";
import "../resources.css";

export const metadata: Metadata = pageMeta({
  path: "/costing-templates",
  title: "Costing Templates | RVYO",
  description: "Costing library categories for interior work, from carpentry and false ceilings to electrical, plumbing and finishes, with the units you need.",
});

export default function CostingTemplatesPage() {
  return (
    <ResourcePage
      tag="Costing Templates"
      title="Build your costing library in an afternoon."
      text="Ready categories with the items and units interior teams price most often. Add your rates once and reuse them across every BOQ, proposal and invoice."
    >
      <section className="mp-section rv-container rs-first">
        <div className="rs-grid rs-grid--costing">
          {COSTING_TEMPLATES.map(({ name, icon: Icon, text, items }) => (
            <article className="rs-template" key={name}>
              <div className="rs-template-head">
                <span className="rs-icon" aria-hidden="true">
                  <Icon />
                </span>
                <span className="rs-chip">{items.length} items</span>
              </div>
              <h3>{name}</h3>
              <p>{text}</p>
              <table className="rs-table">
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col">Unit</th>
                    <th scope="col">Your rate</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((line) => (
                    <tr key={line.item}>
                      <td>{line.item}</td>
                      <td>{line.unit}</td>
                      <td className="rs-rate">₹ —</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </article>
          ))}
        </div>
      </section>
      <section className="mp-section rv-container">
        <div className="rs-note">
          <h2>One library, every estimate.</h2>
          <p>Rates live in one place, so updating a rate keeps future BOQs, proposals and invoices consistent.</p>
          <a className="mp-link" href="/features/costing-library">
            See the Costing Library <ArrowRight aria-hidden="true" />
          </a>
        </div>
      </section>
    </ResourcePage>
  );
}
