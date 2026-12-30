import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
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
import FaqList from "@/components/home/FaqList";
import { CtaBand, Tag, TrustedLogos } from "@/components/home/MarketingBlocks";
import SiteShell from "@/components/site/SiteShell";
import { IntegrationCards, RelatedCards, SectionHead } from "@/components/home/SectionBlocks";
import { FEATURE_CARDS, FEATURE_LINKS, featureHref, type FeatureSlug } from "@/lib/marketing/features";
import { CONTACT_HREF, DEMO_HREF } from "@/lib/marketing/lead-form";
import { SOLUTION_DETAILS, SOLUTION_SLUGS, type SolutionSlug } from "@/lib/marketing/solutions";
import "../../module-page.css";
import "../solutions.css";

// Solutions detail pages, one per industry. Figma "BOQ DESIGN ARENA" › Solutions Template.
// Copy lives in lib/marketing/solutions.ts. Reuses the module-page styles (app/module-page.css)
// plus app/solutions/solutions.css for the hero, task list and migration art. No testimonials yet.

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

/** Icon of a feature page, as shown on /features. */
function featureIcon(slug: FeatureSlug): LucideIcon {
  return FEATURE_CARDS.find((card) => card.slug === slug)?.icon ?? CircleCheck;
}

export function generateStaticParams() {
  return SOLUTION_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!isSolutionSlug(slug)) return {};
  const page = SOLUTION_DETAILS[slug];
  return pageMeta({ path: `/solutions/${slug}`, title: `RVYO for ${page.name}`, description: page.hero.text });
}

export default async function SolutionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isSolutionSlug(slug)) notFound();
  const { strip, hero, problem, overview, workflow, showcase, tasks, integrations, migration, related, faq, cta } = SOLUTION_DETAILS[slug];

  return (
    <SiteShell className="mp-page sp-page">

      {/* Hero */}
      <section className="mp-hero mp-hero--left">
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

      <TrustedLogos>{strip}</TrustedLogos>

      {/* Problem */}
      <section className="mp-section rv-container" id="problem">
        <SectionHead tag={problem.tag} title={problem.title} text={problem.text} layout="split" />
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
        <SectionHead tag="The RVYO Way" title={overview.title} text={overview.text} layout="center" />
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
        <SectionHead tag={workflow.tag} title={workflow.title} cta={{ label: "See the Full Workflow", href: "/product#platform-map" }} />
        <ol className="mp-steps mp-steps--slider">
          {workflow.steps.map((step, i) => {
            const Icon = featureIcon(step.slug);
            return (
            <li className="mp-step" key={step.title}>
              <div className="mp-step-top">
                <span className="mp-step-icon">
                  <Icon aria-hidden="true" />
                </span>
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
            );
          })}
        </ol>
      </section>

      {/* Product showcase */}
      <section className="mp-section mp-section--glow" id="showcase">
        <div className="rv-container">
          <SectionHead tag="Inside RVYO" title={showcase.title} text={showcase.text} cta={{ label: "Explore the Platform", href: "/product" }} layout="split" />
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

      <IntegrationCards tag="Integrations" title={integrations.title} text={integrations.text} />

      {/* Easy migration: continues the grey band (Figma second "More control" block) */}
      <section className="mp-band mp-band--join" id="migration">
        <div className="rv-container">
          <SectionHead
            tag="Easy Migration"
            title={migration.title}
            text={migration.text}
            cta={{ label: "Talk to Our Migration Team", href: CONTACT_HREF, brand: true }}
          />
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
            <span className="sp-migrate-line">
              <ArrowRight />
            </span>
            <span className="sp-migrate-target">
              <img src="/assets/home/rvyo-mark.svg" alt="" />
              RVYO
            </span>
          </div>
        </div>
      </section>

      {/* Related features */}
      <RelatedCards
        tag="Related Features"
        title={related.title}
        text={related.text}
        cards={related.cards.map(([tag, text, cta]) => ({ tag, text, cta, href: FEATURE_LINKS[tag] ? featureHref(FEATURE_LINKS[tag]) : "/features" }))}
      />

      <FaqList tag="FAQs" title={faq.title} text={faq.text} items={faq.items.map(([q, a]) => ({ q, a }))} />

      <CtaBand tag="Get Started" title={cta.title} text={cta.text} variant="glow" />
    </SiteShell>
  );
}
