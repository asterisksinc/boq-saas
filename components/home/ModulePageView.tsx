import { ArrowRight } from "lucide-react";
import Scene from "@/components/illustrations/Scene";
import { MODULE_VIEWS } from "@/components/illustrations/feature-views";
import { CARD_SCENE } from "@/lib/illustrations/scenes";
import { FaqSection } from "@/components/home/IntegrationBlocks";
import { CtaBand, Tag, TrustedLogos } from "@/components/home/MarketingBlocks";
import SiteShell from "@/components/site/SiteShell";
import { IntegrationCards, RelatedCards, SectionHead } from "@/components/home/SectionBlocks";
import { solutionHref, type ModulePage, type StepsSection } from "@/lib/marketing/modules";

// Shared template for the module pages (Moodboards, Vendor Marketplace, Client Portal).
// Figma "BOQ DESIGN ARENA" › Moodboard / Vendor Marketplace / Client Portal. Styles: app/module-page.css
// (pages also import app/home.css and app/connect/connect.css for the FAQ with the help card).

function Steps({ section, glow = false }: { section: StepsSection; glow?: boolean }) {
  const withPoints = section.steps.some((s) => s.points);
  return (
    <section className={`mp-section ${glow ? "mp-section--glow" : ""}`.trim()} id={section.id}>
      <div className="rv-container">
        <SectionHead
          tag={section.tag}
          title={section.title}
          text={section.text}
          cta={section.cta ? { label: section.cta, href: "#overview" } : undefined}
        />
        <ol
          className={`mp-steps ${withPoints ? "mp-steps--slider" : ""}`.trim()}
          tabIndex={withPoints ? 0 : undefined}
          aria-label={withPoints ? section.title : undefined}
          style={{ ["--mp-steps" as string]: section.steps.length }}
        >
          {section.steps.map(({ tag, text, points, icon: Icon }, i) => (
            <li className="mp-step" key={tag}>
              <div className="mp-step-top">
                {Icon ? (
                  <span className="mp-step-icon">
                    <Icon aria-hidden="true" />
                  </span>
                ) : null}
                <small>Step {String(i + 1).padStart(2, "0")}</small>
              </div>
              <h3>{tag}</h3>
              <p>{text}</p>
              {points ? (
                <ul>
                  {points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default function ModulePageView({ page }: { page: ModulePage }) {
  const { hero, problem, bento, showcase, integrations, audience, related, faq, cta } = page;

  return (
    <SiteShell className="mp-page">

      {/* Hero */}
      <section className="mp-hero">
        <div className="mp-hero-copy rv-container">
          <Tag arrow>{hero.tag}</Tag>
          <h1>{hero.title}</h1>
          <p className="rv-lead">{hero.text}</p>
          <div className="mp-actions">
            <a className="rv-btn rv-btn-brand" href="/register">
              <span className="rv-btn-dot" aria-hidden="true" />
              Start Free
            </a>
            <a className="rv-btn rv-btn-dark" href={hero.secondary.href}>
              {hero.secondary.label}
            </a>
          </div>
        </div>
        <div className="mp-hero-shot rv-container">
          {MODULE_VIEWS[page.slug].hero}
        </div>
      </section>

      <TrustedLogos>{page.strip}</TrustedLogos>

      {/* Problem */}
      <section className="mp-section rv-container" id="problem">
        <SectionHead tag={problem.tag} title={problem.title} text={problem.text} layout="split" />
        <ul className="mp-cards">
          {problem.cards.map(({ tag, text }) => (
            <li className="mp-card" key={tag}>
              <div className="mp-art" aria-hidden="true">
                <Scene scene={CARD_SCENE[tag]} />
              </div>
              <h3>{tag}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Bento: core workflow (Moodboards) or solution overview */}
      <section className="mp-section rv-container" id={bento.id}>
        <SectionHead tag={bento.tag} title={bento.title} text={bento.text} layout="center" />
        <ul className={`mp-bento mp-bento--${bento.cards.length}`}>
          {bento.cards.map(({ tag, text }, i) => (
            <li className="mp-bento-card" key={tag}>
              <div className="mp-art" aria-hidden="true">
                <Scene scene={CARD_SCENE[tag]} />
              </div>
              <div className="mp-bento-body">
                {bento.id === "workflow" ? <small>Step {String(i + 1).padStart(2, "0")}</small> : null}
                <h3>{tag}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {page.steps ? <Steps section={page.steps} /> : null}

      {/* Product experience / showcase */}
      <section className="mp-section mp-section--glow" id="showcase">
        <div className="rv-container">
          <SectionHead tag={showcase.tag} title={showcase.title} text={showcase.text} cta={{ label: showcase.cta, href: showcase.ctaHref }} layout="split" />
          <div className="mp-shot">
            {MODULE_VIEWS[page.slug].showcase}
          </div>
          <ul className="mp-points">
            {showcase.points.map(({ icon: Icon, tag, text }) => (
              <li key={tag}>
                <Icon aria-hidden="true" />
                <div>
                  <h3>{tag}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {page.flow ? <Steps section={page.flow} /> : null}

      {/* Integrations: 3 × 2 cards (Figma "More control at every stage") */}
      {integrations ? <IntegrationCards tag={integrations.tag} title={integrations.title} text={integrations.text} items={integrations.items} /> : null}

      {/* Who it's for */}
      <section className="mp-section rv-container" id="who-its-for">
        <SectionHead
          tag={audience.tag}
          title={audience.title}
          text={audience.text}
          cta={audience.cta ? { label: audience.cta, href: "/#solutions", brand: true } : undefined}
        />
        <ul className={`mp-audience ${audience.cards.length === 6 ? "mp-audience--6" : ""}`.trim()}>
          {audience.cards.map(({ icon: Icon, tag, text, solution }) => (
            <li key={tag}>
              <span className="mp-audience-icon">
                <Icon aria-hidden="true" />
              </span>
              <h3>{tag}</h3>
              <p>{text}</p>
              <a className="mp-link" href={solutionHref(solution)}>
                Explore Solution <ArrowRight aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* Related features */}
      {related ? <RelatedCards tag={related.tag} title={related.title} text={related.text} cards={related.cards} /> : null}

      <FaqSection
        tag={faq.tag}
        title={faq.title}
        faqs={faq.items}
        help={{ title: "Still have a question?", text: faq.help, cta: "Talk to Us", href: "/contact" }}
      />

      <CtaBand tag={cta.tag} title={cta.title} text={cta.text} />
    </SiteShell>
  );
}
