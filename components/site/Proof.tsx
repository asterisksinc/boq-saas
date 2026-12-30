import { SectionHead } from "@/components/home/SectionBlocks";
import { Tag } from "@/components/home/MarketingBlocks";
import { COMPANY_METRICS, TESTIMONIALS } from "@/lib/marketing/proof";

/** Customer quotes in the Figma three-column layout. Renders nothing until lib/marketing/proof.ts has real quotes. */
export function Testimonials({ tag, title, text }: { tag: string; title: string; text: string }) {
  if (TESTIMONIALS.length === 0) return null;
  return (
    <section className="rv-testimonials" id="testimonials">
      <div className="rv-container">
        <div className="rv-section-head">
          <Tag>{tag}</Tag>
          <h2 className="rv-h2">{title}</h2>
          <p className="rv-lead">{text}</p>
        </div>
        <ul className="rv-testimonial-grid">
          {TESTIMONIALS.map(({ quote, name, company, photo }) => (
            <li className="rv-quote" key={name}>
              <blockquote>{quote}</blockquote>
              <div className="rv-author">
                {photo ? <img src={photo} alt="" width={50} height={50} loading="lazy" /> : null}
                <div>
                  <strong>{name}</strong>
                  <span>{company}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** About › "Our Journey in Data". Renders nothing until lib/marketing/proof.ts has real figures. */
export function CompanyMetrics() {
  if (COMPANY_METRICS.length === 0) return null;
  return (
    <section className="mp-section rv-container" id="journey">
      <SectionHead
        tag="Our Journey in Data"
        title="Numbers that show how design businesses grow with RVYO."
        text="Every number reflects real work managed on the platform. From first lead to final payment, here is the progress we've made together."
        layout="split"
      />
      <ul className="mp-cards mp-metrics">
        {COMPANY_METRICS.map(({ tag, value, title, text }) => (
          <li className="mp-card" key={tag}>
            <Tag>{tag}</Tag>
            <strong>{value}</strong>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
