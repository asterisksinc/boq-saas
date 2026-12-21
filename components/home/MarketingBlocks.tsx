import { ChevronRight } from "lucide-react";
import { marketingSolutions } from "@/lib/marketing-solutions";
import { FEATURE_LINKS, featureHref } from "@/lib/marketing/features";
import { modulePath } from "@/lib/marketing/modules";
import { CONTACT_HREF, DEMO_HREF } from "@/lib/marketing/lead-form";

// Shared building blocks for the RVYO marketing pages (Home, Features). Styles live in app/home.css under .rv-home.

/** Store listings for the mobile apps. Placeholders until the listings are live. */
const PLAY_STORE_HREF = "#";
const APP_STORE_HREF = "#";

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

/** "Trusted by …" line over the scrolling customer logos. */
export function TrustedLogos({ children }: { children: React.ReactNode }) {
  return (
    <section className="rv-trusted-wrap">
      <div className="rv-trusted rv-container">
        <p>{children}</p>
        <div className="rv-logos" aria-label="Customer logos">
          <div className="rv-logos-track">
            <img src="/assets/home/logos.svg" alt="" />
            <img src="/assets/home/logos.svg" alt="" aria-hidden="true" />
          </div>
        </div>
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

/** Tile grid with the RVYO hub in the middle and the six integration icons around it. */
export function IntegrationsArt({ className = "" }: { className?: string }) {
  return (
    <div className={`rv-integrations-art ${className}`.trim()}>
      <img src="/assets/home/integrations.png" alt="" width={850} height={446} loading="lazy" />
      <ul aria-label="Integrations">
        {integrationIcons.map((icon) => (
          <li key={icon.file} style={{ left: `${icon.x}%`, top: `${icon.y}%` }} title={icon.name}>
            <img src={`/assets/home/integrations/${icon.file}.${icon.ext ?? "svg"}`} alt={icon.name} />
          </li>
        ))}
      </ul>
      <span className="rv-integrations-hub">
        <img src="/assets/home/rvyo-logo.png" alt="RVYO" />
      </span>
    </div>
  );
}

/** "Connect your platforms": RVYO hub with the integration icons around it. */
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
          <img className="rv-cta-split-shot rv-cta-split-shot--top" src="/assets/home/workflow-leads.jpg" alt="" loading="lazy" />
          <img className="rv-cta-split-shot rv-cta-split-shot--bottom" src="/assets/features/costing.jpg" alt="" loading="lazy" />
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

const testimonials = {
  ananya: {
    quote: "RVYO helped us bring our project details, BOQs, and client communication into one place. It has made our workflow much more organised.",
    name: "Ananya Sharma",
    role: "Studio Ananya, Mumbai",
    avatar: "/assets/home/testimonials/ananya.jpg",
  },
  rohan: {
    quote: "Earlier, our BOQs and cost sheets were spread across multiple files. RVYO gives us a much clearer way to manage estimates and project costs.",
    name: "Rohan Mehta",
    role: "Mehta Design Works, Delhi",
    avatar: "/assets/home/testimonials/rohan.jpg",
  },
  priya: {
    quote: "The lead and invoice views make it easier to see what needs attention. It has helped our team stay more organised.",
    name: "Priya Nair",
    role: "Nair Interiors, Bengaluru",
    avatar: "/assets/home/testimonials/priya.jpg",
  },
  arjun: {
    quote: "Creating mood boards used to take a lot of time. RVYO makes it easier to organise images and present ideas to clients.",
    name: "Arjun Kapoor",
    role: "Kapoor Design Studio, Pune",
    avatar: "/assets/home/testimonials/arjun.jpg",
  },
  sneha: {
    quote: "We wanted one place to manage projects, costs, and client communication. RVYO gives our team that clarity.",
    name: "Sneha Iyer",
    role: "Iyer Design House, Chennai",
    avatar: "/assets/home/testimonials/sneha.jpg",
  },
};

// Placeholder stock portraits from Unsplash (Unsplash License) until real customer photos are available.

function Quote({ data, size }: { data: (typeof testimonials)[keyof typeof testimonials]; size: "short" | "tall" }) {
  return (
    <figure className={`rv-quote is-${size}`} style={{ margin: 0 }}>
      <div className="rv-quote-top">
        <img src="/assets/home/stars.svg" alt="Rated 5 out of 5" />
        <blockquote>“{data.quote}”</blockquote>
      </div>
      <figcaption className="rv-author">
        <img src={data.avatar} alt="" width={50} height={50} loading="lazy" />
        <div>
          <strong>{data.name}</strong>
          <span>{data.role}</span>
        </div>
      </figcaption>
    </figure>
  );
}

/** Customer quotes in three columns with the hillside photo in the middle. */
export function Testimonials({
  tag,
  title = "Built for the way interior design businesses work",
  text = "See how design studios and business owners use RVYO to bring clarity to their projects, clients, and operations.",
}: {
  tag: string;
  title?: string;
  text?: string;
}) {
  return (
    <section className="rv-testimonials" id="insights">
      <div className="rv-container">
        <div className="rv-section-head">
          <Tag>{tag}</Tag>
          <h2 className="rv-h2">{title}</h2>
          <p className="rv-lead">{text}</p>
        </div>
        <div className="rv-testimonial-grid">
          <div className="rv-testimonial-col">
            <Quote data={testimonials.priya} size="short" />
            <Quote data={testimonials.ananya} size="tall" />
          </div>
          <div className="rv-testimonial-col">
            <div className="rv-testimonial-photo">
              <img src="/assets/home/testimonial-photo.jpg" alt="Person sitting on a misty green hillside" loading="lazy" />
            </div>
            <Quote data={testimonials.sneha} size="short" />
          </div>
          <div className="rv-testimonial-col">
            <Quote data={testimonials.arjun} size="short" />
            <Quote data={testimonials.rohan} size="tall" />
          </div>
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
  "Case Studies": "/case-studies",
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
    ["Resources", ["Resource Center", "Blog", "BOQ Templates", "Costing Templates", "Guides", "Case Studies", "Product Updates", "Help Center", "FAQs"]],
  ],
  [
    ["Company", ["About RVYO", "Customers", "Contact", "Book a Demo"]],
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
  if (item === "About RVYO") return "/about";
  if (group === "Product" && ["Relationship & Projects", "Design & Estimations", "Sales & Finance"].includes(item)) return "/features#core-features";
  if (item === "Pricing") return `${home}#pricing`;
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
              <p>RVYO brings the commercial workflow of interior design teams into one connected platform</p>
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
                <div className="rv-footer-group">
                  <h3>Download Our App</h3>
                  <div className="rv-store-badges">
                    <a className="rv-store-badge" href={PLAY_STORE_HREF} aria-label="Get it on Google Play">
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#2196f3" d="M3.6 2.2 13.5 12l-9.9 9.8c-.4-.2-.6-.7-.6-1.2V3.4c0-.5.2-1 .6-1.2z" />
                        <path fill="#34a853" d="M3.6 2.2c.4-.3 1-.3 1.6 0l11.4 6.9-3.1 2.9z" />
                        <path fill="#ea4335" d="M3.6 21.8 13.5 12l3.1 2.9-11.4 6.9c-.6.3-1.2.3-1.6 0z" />
                        <path fill="#fbbc04" d="m16.6 9.1 3.9 2.3c.7.4.7 1 0 1.3l-3.9 2.2-3.1-2.9z" />
                      </svg>
                      <span>
                        <small>GET IT ON</small>
                        Google Play
                      </span>
                    </a>
                    <a className="rv-store-badge" href={APP_STORE_HREF} aria-label="Download on the App Store">
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#ffffff"
                          d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
                        />
                      </svg>
                      <span>
                        <small>Download on the</small>
                        App Store
                      </span>
                    </a>
                  </div>
                </div>
              )}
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
            <a className="rv-footer-locale" href="#">
              <img src="/assets/home/globe.svg" alt="" aria-hidden="true" />
              India (English)
            </a>
            <small>© 2026 Rvyo, Pvt. Ltd.</small>
          </div>
          <div className="rv-footer-brand">
            <a className="rv-logo" href="/" aria-label="RVYO home">
              RVYO
              <img src="/assets/home/rvyo-mark.svg" alt="" aria-hidden="true" />
            </a>
            <span className="rv-footer-credit">assembled by Asterisks.Inc</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
