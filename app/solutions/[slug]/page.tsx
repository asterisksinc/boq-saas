import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ChartColumn,
  ChartLine,
  CircleCheck,
  Database,
  FileSpreadsheet,
  FileText,
  Folder,
  GitBranch,
  Image,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  Library,
  Link,
  ListChecks,
  Notebook,
  Percent,
  Phone,
  Receipt,
  Table,
  Tags,
  TrendingUp,
  Upload,
  UserPlus,
  Users,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";
import HomeNav from "@/components/home/HomeNav";
import { FaqSection } from "@/components/home/IntegrationBlocks";
import { CtaBand, IntegrationsSection, SiteFooter, Tag, TrustedLogos } from "@/components/home/MarketingBlocks";
import { FEATURE_LINKS, featureHref, type FeatureSlug } from "@/lib/marketing/features";
import { CONTACT_HREF, DEMO_HREF } from "@/lib/marketing/lead-form";
import { SOLUTION_DETAILS, SOLUTION_SLUGS, type SolutionSlug } from "@/lib/marketing/solutions";
import "../../home.css";
import "../../connect/connect.css";
import "../../module-page.css";
import "../solutions.css";

// Solutions detail pages, one per industry. Figma "BOQ DESIGN ARENA" › Solutions Template.
// Copy lives in lib/marketing/solutions.ts. Reuses the module-page styles (app/module-page.css)
// plus app/solutions/solutions.css for the task list and migration block. No testimonials yet.

const ICONS: Record<string, LucideIcon> = {
  "user-plus": UserPlus,
  table: Table,
  "check-circle": CircleCheck,
  "list-checks": ListChecks,
  receipt: Receipt,
  "layout-dashboard": LayoutDashboard,
  link: Link,
  chart: ChartLine,
  phone: Phone,
  upload: Upload,
  "file-text": FileText,
  folder: Folder,
  "trending-up": TrendingUp,
  users: Users,
  "layout-template": LayoutTemplate,
  layers: Layers,
  library: Library,
  "bar-chart": ChartColumn,
  "git-branch": GitBranch,
  percent: Percent,
  wallet: Wallet,
  image: Image,
  tags: Tags,
  zap: Zap,
  notebook: Notebook,
};

function icon(name: string): LucideIcon {
  return ICONS[name] ?? CircleCheck;
}

/** Display name for a feature page, e.g. "boq-creation" → "BOQ Creation". */
function featureName(slug: FeatureSlug) {
  return Object.keys(FEATURE_LINKS).find((label) => FEATURE_LINKS[label] === slug) ?? slug;
}

function isSolutionSlug(slug: string): slug is SolutionSlug {
  return slug in SOLUTION_DETAILS;
}

function SectionHead({ tag, title, text, cta }: { tag: string; title: string; text?: string; cta?: { label: string; href: string } }) {
  return (
    <div className="mp-head">
      <div>
        <Tag>{tag}</Tag>
        <h2 className="rv-h2">{title}</h2>
        {text ? <p className="rv-lead">{text}</p> : null}
      </div>
      {cta ? (
        <a className="rv-btn rv-btn-dark" href={cta.href}>
          <span className="rv-btn-dot" aria-hidden="true" />
          {cta.label}
        </a>
      ) : null}
    </div>
  );
}

export function generateStaticParams() {
  return SOLUTION_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!isSolutionSlug(slug)) return {};
  const page = SOLUTION_DETAILS[slug];
  return { title: `RVYO for ${page.name}`, description: page.hero.text };
}

export default async function SolutionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isSolutionSlug(slug)) notFound();
  const { hero, trusted, problem, overview, workflow, showcase, tasks, integrations, migration, related, faq, cta } = SOLUTION_DETAILS[slug];

  return (
    <main className="rv-home mp-page sp-page">
      <HomeNav />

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
            <a className="rv-btn rv-btn-dark" href={DEMO_HREF}>
              Book a Demo
            </a>
          </div>
        </div>
        <div className="mp-hero-shot rv-container">
          <img src="/assets/home/hero-dashboard.png" alt="RVYO dashboard" />
        </div>
      </section>

      <TrustedLogos>{trusted}</TrustedLogos>

      {/* Problem */}
      <section className="mp-section rv-container" id="problem">
        <SectionHead tag={problem.tag} title={problem.title} text={problem.text} />
        <ul className="mp-cards">
          {problem.cards.map(([title, text], i) => (
            <li className="mp-card" key={title}>
              <span className="sp-num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Solution overview (bento) */}
      <section className="mp-section rv-container" id="overview">
        <SectionHead tag="The RVYO Way" title={overview.title} text={overview.text} />
        <ul className="mp-bento">
          {overview.cards.map(([name, title, text]) => {
            const Icon = icon(name);
            return (
              <li className="mp-bento-card" key={title}>
                <div className="mp-art" aria-hidden="true">
                  <span className="mp-tile">
                    <Icon />
                  </span>
                </div>
                <div className="mp-bento-body">
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Workflow */}
      <section className="mp-section rv-container" id="workflow">
        <SectionHead tag={workflow.tag} title={workflow.title} cta={{ label: "See the Full Workflow", href: "/product#flow" }} />
        <ol className="mp-steps mp-steps--slider">
          {workflow.steps.map((step, i) => (
            <li className="mp-step" key={step.title}>
              <div className="mp-step-top">
                <small>Step {String(i + 1).padStart(2, "0")}</small>
              </div>
              <h3>{step.title}</h3>
              <p>{step.sub}</p>
              <ul>
                {step.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              <a className="mp-link sp-step-link" href={featureHref(step.slug)}>
                {featureName(step.slug)} <ArrowRight aria-hidden="true" />
              </a>
            </li>
          ))}
        </ol>
      </section>

      {/* Product showcase */}
      <section className="mp-section mp-section--glow" id="showcase">
        <div className="rv-container">
          <SectionHead tag="Inside RVYO" title={showcase.title} text={showcase.text} cta={{ label: "Explore the Platform", href: "/product" }} />
          <div className="mp-shot">
            <img src="/assets/features/insights.jpg" alt="RVYO dashboard with projects, tasks, and finances" loading="lazy" />
          </div>
          <ul className="mp-points">
            {showcase.cards.map(([name, title, text]) => {
              const Icon = icon(name);
              return (
                <li key={title}>
                  <Icon aria-hidden="true" />
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Tasks you can get done: sticky heading, cards scroll past it */}
      <section className="mp-section rv-container sp-tasks" id="tasks">
        <div className="sp-tasks-head">
          <Tag>What You Can Do</Tag>
          <h2 className="rv-h2">{tasks.title}</h2>
          <p className="rv-lead">{tasks.text}</p>
        </div>
        <ul className="sp-task-list">
          {tasks.items.map(([name, keyword, text]) => {
            const Icon = icon(name);
            return (
              <li key={text}>
                <span className="sp-task-icon" aria-hidden="true">
                  <Icon />
                </span>
                <h3>{keyword}</h3>
                <p>{text}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <IntegrationsSection tag="Integrations" title={integrations.title} text={integrations.text} />

      {/* Easy migration */}
      <section className="mp-section rv-container" id="migration">
        <div className="sp-migrate">
          <div className="sp-migrate-copy">
            <Tag>Easy Migration</Tag>
            <h2 className="rv-h2">{migration.title}</h2>
            <p className="rv-lead">{migration.text}</p>
            <a className="rv-btn rv-btn-brand" href={CONTACT_HREF}>
              <span className="rv-btn-dot" aria-hidden="true" />
              Talk to Our Migration Team
            </a>
          </div>
          <div className="sp-migrate-art" aria-hidden="true">
            <div className="sp-migrate-sources">
              <span>
                <FileSpreadsheet /> Excel sheets
              </span>
              <span>
                <Database /> Your current CRM
              </span>
              <span>
                <Folder /> Project files
              </span>
            </div>
            <ArrowRight className="sp-migrate-arrow" />
            <span className="sp-migrate-target">
              <img src="/assets/home/nav-mark.svg" alt="" />
              RVYO
            </span>
          </div>
        </div>
      </section>

      {/* Related features */}
      <section className="mp-section rv-container" id="related">
        <SectionHead tag="Related Features" title={related.title} text={related.text} />
        <ul className="mp-related">
          {related.cards.map(([tag, text, label]) => {
            const feature = FEATURE_LINKS[tag];
            return (
              <li key={tag}>
                <h3>{tag}</h3>
                <p>{text}</p>
                <a className="mp-link" href={feature ? featureHref(feature) : "/features"}>
                  {label} <ArrowRight aria-hidden="true" />
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      <FaqSection
        tag="FAQs"
        title={faq.title}
        text={faq.text}
        faqs={faq.items.map(([q, a]) => ({ q, a }))}
        help={{ title: "Still have a question?", text: "Our team is happy to walk you through RVYO and your data import.", cta: "Talk to Us", href: CONTACT_HREF }}
      />

      <CtaBand tag="Get Started" title={cta.title} text={cta.text} />

      <SiteFooter />
    </main>
  );
}
