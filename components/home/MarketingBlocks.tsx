import { ChevronRight } from "lucide-react";
import Scene from "@/components/illustrations/Scene";
import { S } from "@/lib/illustrations/scenes";
import { marketingSolutions } from "@/lib/marketing-solutions";
import { FEATURE_LINKS, featureHref } from "@/lib/marketing/features";
import { modulePath } from "@/lib/marketing/modules";
import { CONTACT_HREF, DEMO_HREF } from "@/lib/marketing/lead-form";

// Shared building blocks for the RYVO marketing pages (Home, Features). Styles live in app/home.css under .rv-home.

export function Tag({ children, arrow = false }: { children: React.ReactNode; arrow?: boolean }) {
  return (
    <span className="rv-tag">
      {children}
      {arrow && (
        <svg viewBox="0 0 8 8" fill="none" aria-hidden="true">
          <path d="M1 4h6M4.5 1.5 7 4 4.5 6.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

/** Single line under a hero. */
export function TrustedLogos({ children }: { children: React.ReactNode }) {
  return (
    <section className="rv-trusted-wrap">
      <div className="rv-trusted rv-container">
        <p>{children}</p>
      </div>
    </section>
  );
}

const integrationIcons: { name: string; file: string; ext?: string; x: number; y: number }[] = [
  { name: "Razorpay", file: "razorpay", x: 35.29, y: 22.2 },
  { name: "Email", file: "email", x: 19.53, y: 49.9 },
  { name: "WhatsApp", file: "whatsapp", x: 35.29, y: 77.35 },
  { name: "Google Ads", file: "google-ads", x: 64.7, y: 22.2 },
  { name: "Meta Ads", file: "meta-ads", x: 80.35, y: 49.9 },
  { name: "Custom Website", file: "custom-website", ext: "png", x: 64.7, y: 77.35 },
];

/** Tile grid with the RYVO hub in the middle and the six integration icons around it. */
export function IntegrationsArt({ className = "" }: { className?: string }) {
  return (
    <div className={`rv-integrations-art ${className}`.trim()} data-scene>
      <img src="/assets/home/integrations.png" alt="" width={850} height={446} loading="lazy" />
      <ul aria-label="Integrations">
        {integrationIcons.map((icon) => (
          <li key={icon.file} style={{ left: `${icon.x}%`, top: `${icon.y}%` }} title={icon.name}>
            <img src={`/assets/home/integrations/${icon.file}.${icon.ext ?? "svg"}`} alt={icon.name} />
          </li>
        ))}
      </ul>
      {integrationIcons.map((icon, i) => (
        <i className="rv-signal" aria-hidden="true" key={icon.file} style={{ left: `${icon.x}%`, top: `${icon.y}%`, "--dx": 50 - icon.x, "--dy": 50 - icon.y, "--i": i } as React.CSSProperties} />
      ))}
      <span className="rv-integrations-hub">
        <img src="/assets/home/rvyo-logo.png" alt="RYVO" />
      </span>
    </div>
  );
}

/** "Connect your platforms": RYVO hub with the integration icons around it. */
export function IntegrationsSection({ tag, title, text, id = "integrations" }: { tag: string; title: React.ReactNode; text: string; id?: string }) {
  return (
    <section className="rv-integrations" id={id}>
      <div className="rv-section-head">
        <Tag>{tag}</Tag>
        <h2 className="rv-h2">{title}</h2>
      </div>
      <IntegrationsArt />
      <div className="rv-integrations-body">
        <p className="rv-lead">{text}</p>
        <a className="rv-btn rv-btn-dark" href="/connect">
          <span className="rv-btn-dot" aria-hidden="true" />
          Explore Integrations
        </a>
      </div>
    </section>
  );
}

/** Blue CTA band near the bottom of the page. */
export function CtaBand({
  tag,
  title,
  text,
  primary = { label: "Start Free", href: "/register" },
  secondary = { label: "Book a Demo", href: DEMO_HREF },
  variant = "blue",
}: {
  tag?: string;
  title: string;
  text: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
  /**
   * "glow": white band with the blue light-beam glow (Figma Legal / Integrations CTA).
   * "split": grey card, copy on the left, product screenshots floating over a checker panel on the right.
   */
  variant?: "blue" | "glow" | "split";
}) {
  if (variant === "split") {
    return (
      <section className="rv-cta-split rv-container" id="demo">
        <div className="rv-cta-split-copy">
          {tag ? <Tag>{tag}</Tag> : null}
          <h2>{title}</h2>
          <p>{text}</p>
          <div className="rv-cta-split-actions">
            <a className="rv-btn rv-btn-brand" href={primary.href}>
              <span className="rv-btn-dot" aria-hidden="true" />
              {primary.label}
            </a>
            <a className="rv-btn rv-btn-dark" href={secondary.href}>
              {secondary.label}
            </a>
          </div>
        </div>
        <div className="rv-cta-split-art" aria-hidden="true">
          <span className="rv-cta-split-checker" />
          <div className="rv-cta-split-shot rv-cta-split-shot--top" data-parallax style={{ "--depth": "26px" } as React.CSSProperties}>
            <Scene scene={S.payments} />
          </div>
          <div className="rv-cta-split-shot rv-cta-split-shot--bottom" data-parallax style={{ "--depth": "-18px" } as React.CSSProperties}>
            <Scene scene={S.boq} />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={`rv-cta rv-container ${variant === "glow" ? "rv-cta--glow" : ""}`.trim()} id="demo">
      <div className="rv-cta-inner">
        {tag ? <span className="rv-cta-tag">{tag}</span> : null}
        <h2>{title}</h2>
        <p>{text}</p>
        <div className="rv-cta-actions">
          <a className={`rv-btn ${variant === "glow" ? "rv-btn-brand" : "rv-btn-light"}`} href={primary.href}>
            <span className="rv-btn-dot" aria-hidden="true" />
            {primary.label}
          </a>
          <a className="rv-btn rv-btn-dark" href={secondary.href}>
            {secondary.label}
          </a>
        </div>
      </div>
    </section>
  );
}

const legalLinks: Record<string, string> = {
  "Privacy Policy": "/privacy-policy",
  "Terms of Service": "/terms-of-service",
  "Cookie Policy": "/cookie-policy",
  "Refund Policy": "/refund-policy",
  "Data Processing": "/data-processing",
  Security: "/security",
  "Acceptable Use Policy": "/acceptable-use-policy",
};

const integrationLinks: Record<string, string> = {
  "Google Ad Forms": "google-ads",
  "Meta Ad Forms": "meta-ads",
  "Custom Forms": "custom-website",
  WhatsApp: "whatsapp",
  Email: "email",
  Razorpay: "razorpay",
};

const resourceLinks: Record<string, string> = {
  "Resource Center": "/resources",
  Blog: "/blog",
  "BOQ Templates": "/boq-templates",
  "Costing Templates": "/costing-templates",
  Guides: "/guides",
  "Product Updates": "/product-updates",
  "Help Center": "/help-center",
  FAQs: "/faqs",
};

type FooterGroup = [string, string[]];

const footerColumns: FooterGroup[][] = [
  [["Product", ["Product Overview", "Relationship & Projects", "Design & Estimations", "Sales & Finance", "Integrations", "Vendor Marketplace", "Pricing", "Mood Board Generator", "Client Portal"]]],
  [
    ["Solutions", ["Interior Designers", "Interior Design Studios", "Architecture Firms", "Turnkey Contractors", "Design-Build Firms", "Modular Furniture Companies", "Interior Contractors", "Growing Project Teams"]],
    [
      "Features",
      [
        "BOQ Creation",
        "Excel Import",
        "BOQ Templates",
        "Client Approvals",
        "Documents",
        "Costing Library",
        "Project Management",
        "Lead Management",
        "Project Activities",
        "Invoicing",
        "Proposals",
        "Expense Management",
        "Payments Tracking",
        "Margin Tracking",
        "Reporting",
      ],
    ],
  ],
  [
    ["Integrations", ["Google Ad Forms", "Meta Ad Forms", "Custom Forms", "WhatsApp", "Email", "Razorpay", "All Integrations"]],
    ["Resources", ["Resource Center", "Blog", "BOQ Templates", "Costing Templates", "Guides", "Product Updates", "Help Center", "FAQs"]],
  ],
  [
    ["Company", ["About RYVO", "Contact", "Book a Demo"]],
    ["Legal", Object.keys(legalLinks)],
  ],
];

/** `home` is "" on the home page (in-page anchors) and "/" elsewhere, so anchors point back to the home sections. */
function footerHref(group: string, item: string, home: string) {
  if (group === "Legal") return legalLinks[item];
  if (group === "Resources") return resourceLinks[item];
  if (group === "Solutions") {
    const solution = marketingSolutions.find((entry) => entry.title === item.replace("-", " "));
    return solution ? `/solutions/${solution.slug}` : `${home}#solutions`;
  }
  if ((group === "Features" || group === "Product") && item in FEATURE_LINKS) return featureHref(FEATURE_LINKS[item]);
  if (group === "Features") return "/features#core-features";
  if (item === "Product Overview") return "/product";
  if (item === "Vendor Marketplace") return modulePath["vendor-marketplace"];
  if (item === "Client Portal") return modulePath["client-portal"];
  if (item === "Mood Board Generator") return modulePath["mood-boards"];
  if (item === "About RYVO") return "/about";
  if (group === "Product" && ["Relationship & Projects", "Design & Estimations", "Sales & Finance"].includes(item)) return "/features#core-features";
  if (item === "Pricing") return "/pricing";
  if (group === "Integrations") return item in integrationLinks ? `/connect/${integrationLinks[item]}` : "/connect";
  if (item === "Integrations") return "/connect";
  if (item === "Book a Demo") return DEMO_HREF;
  if (item === "Contact") return CONTACT_HREF;
  return "#";
}

export function SiteFooter({ onHome = false }: { onHome?: boolean }) {
  const home = onHome ? "" : "/";
  return (
    <footer className="rv-footer" id="company">
      <div className="rv-footer-top">
        <div className="rv-footer-shell">
          <div className="rv-footer-intro">
            <div>
              <h2>
                Build better projects.
                <br />
                Run a better business.
              </h2>
              <p>RYVO brings the commercial workflow of interior design teams into one connected platform</p>
            </div>
            <a className="rv-footer-start" href="/register">
              Get Started <ChevronRight />
            </a>
          </div>
          <div className="rv-footer-cards">
            <div className="rv-footer-card">
              <span className="rv-footer-card-icon">
                <img src="/assets/home/footer-tag.svg" alt="" aria-hidden="true" />
              </span>
              <h3>Find Your Right Plan</h3>
              <p>Choose a plan that fits your team today and scales with your workflow tomorrow.</p>
              <a className="rv-footer-link" href={`${home}#pricing`}>
                View Pricing <ChevronRight />
              </a>
            </div>
            <div className="rv-footer-card">
              <span className="rv-footer-card-icon">
                <img src="/assets/home/footer-code.svg" alt="" aria-hidden="true" />
              </span>
              <h3>Connect Your Workflow</h3>
              <p>Connect forms, communication, and payments with the tools your business already uses.</p>
              <a className="rv-footer-link" href="/connect">
                Explore Integrations <ChevronRight />
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="rv-footer-shell">
        <div className="rv-footer-columns">
          {footerColumns.map((groups, index) => (
            <div className="rv-footer-col" key={index}>
              {groups.map(([title, items]) => (
                <div className="rv-footer-group" key={title}>
                  <h3>{title}</h3>
                  <ul>
                    {items.map((item) => (
                      <li key={item}>
                        <a href={footerHref(title, item, home)}>{item}</a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {index === footerColumns.length - 1 && (
                <a className="rv-footer-link" href="/login">
                  Sign in <ChevronRight />
                </a>
              )}
            </div>
          ))}
        </div>
        <div className="rv-footer-bottom">
          <div>
            <span className="rv-footer-locale">
              <img src="/assets/home/globe.svg" alt="" aria-hidden="true" />
              India (English)
            </span>
            <small>© 2026 Rvyo, Pvt. Ltd.</small>
          </div>
          <div className="rv-footer-brand">
            <a className="rv-logo" href="/" aria-label="RYVO home">
              RYVO
              <img src="/assets/home/rvyo-mark.svg" alt="" aria-hidden="true" />
            </a>
            <span className="rv-footer-credit">assembled by Asterisks.Inc</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
