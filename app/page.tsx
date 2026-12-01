import DarkWorkflowIndex from "@/components/home/DarkWorkflowIndex";
import HomeNav from "@/components/home/HomeNav";
import HomePricing from "@/components/home/HomePricing";
import { CtaBand, IntegrationsSection, SiteFooter, Tag, TrustedLogos } from "@/components/home/MarketingBlocks";
import "./home.css";

// Rebuilt from Figma "BOQ DESIGN ARENA" › PUBLIC PAGES › Home (node 327:10705).
// Images live in /public/assets/home (exported from Figma); the hero background (/public/assets/home/hero-bg.jpg) is a web-sized copy of /public/assets/herosection-ryvo-image.png.

// Copy: "Landing Page Copy" doc (sections 01–08).
const topFeatures = [
  ["Lead Management", "Capture, track, and convert enquiries from first contact to won project."],
  ["BOQ Builder", "Create structured, client-ready BOQs without starting from scratch."],
  ["Cost Control", "Track project costs, quantities, rates, and margins with clarity."],
];

const bottomFeatures = [
  ["Invoicing", "Create, send, and track invoices connected to your project workflow."],
  ["Mood Boards", "Create, organise, and present design mood boards in a few clicks."],
];

const workflowPoints = [
  ["Project Creation", "Start every project with organised client and project details."],
  ["BOQ Creation", "Build clear, structured BOQs with quantities, rates, and items."],
  ["Client Sharing", "Share client-ready BOQs without manual formatting or follow-up."],
];

const darkBlocks = [
  {
    id: "leads",
    label: "Leads",
    title: ["Capture and convert", "every enquiry"],
    copy: "Create, manage, and track leads from first contact to won project.",
    image: "/assets/home/workflow-leads.jpg",
    alt: "Lead detail screen with linked projects, BOQs, invoices and contact actions",
  },
  {
    id: "invoices",
    label: "Invoices",
    title: ["Stay on top of", "your finances"],
    copy: "Create, track, and manage invoices and project financials in one place.",
    image: "/assets/home/workflow-invoices.jpg",
    alt: "Invoices list with totals collected, outstanding and overdue",
  },
  {
    id: "mood-boards",
    label: "Mood Boards",
    title: ["Present design direction", "beautifully"],
    copy: "Create organised mood boards from images, templates, and categories in a few clicks.",
    image: "/assets/home/workflow-mood-boards.jpg",
    alt: "Mood board created successfully, ready to download",
  },
];

// Positions are the icon-cell centres in integrations.png (850×446), as percentages.
// Hero background bands (fractions of herosection-ryvo-image.png height). Each band is a slice of
// /assets/home/hero-bg.jpg that stretches leftward and eases back in a staggered 4s loop (see design/hero-loop-animation.html).
const heroBandCuts = [0, 0.195, 0.391, 0.585, 0.78, 0.975, 1];
const heroBands = heroBandCuts.slice(0, -1).map((top, index) => {
  const height = heroBandCuts[index + 1] - top;
  return { top, height, index };
});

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

export default function Home() {
  return (
    <main className="rv-home">
      <HomeNav />

      {/* Hero */}
      <section className="rv-hero" id="product">
        <div className="rv-hero-anim" aria-hidden="true">
          <div className="rv-hero-stage">
            {heroBands.map(({ top, height, index }) => (
              <div className="rv-hero-band" key={index} style={{ top: `${top * 100}%`, height: `${height * 100}%` }}>
                <div
                  className="rv-hero-band-art"
                  style={{ top: `${(-top / height) * 100}%`, height: `${100 / height}%`, animationDelay: `${index * -0.5}s` }}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="rv-hero-inner">
          <div className="rv-hero-copy">
            <Tag arrow>Interior Design OS</Tag>
            <h1>
              Run your Interior Design
              <br />
              Business with clarity.
            </h1>
            <p className="rv-lead">
              Manage leads, BOQs, costs, vendors, projects, invoices, and client communication in one connected platform.
            </p>
            <div className="rv-hero-actions">
              <a className="rv-btn rv-btn-brand" href="/register">
                <span className="rv-btn-dot" aria-hidden="true" />
                Start Free
              </a>
              <a className="rv-btn rv-btn-dark" href="#solutions">
                See How It Works
              </a>
            </div>
          </div>
          <div className="rv-hero-dashboard">
            <img src="/assets/home/hero-dashboard.png" alt="RVYO overview dashboard with project analytics" width={1222} height={654} />
          </div>
        </div>
      </section>

      {/* Trusted by sits on plain white, below the hero background */}
      <TrustedLogos>
        Trusted by <span>Design Firms Throughout India</span>
      </TrustedLogos>

      {/* Core features */}
      <section className="rv-features rv-container" id="features">
        <div className="rv-section-head">
          <Tag>Everything Connected</Tag>
          <h2 className="rv-h2">One platform for your entire design business</h2>
          <p className="rv-lead">
            From the first enquiry to the final invoice, RVYO keeps your projects, costs, clients, and team aligned.
          </p>
        </div>
        <div className="rv-feature-grid">
          <div className="rv-feature-row is-top">
            {topFeatures.map(([title, copy]) => (
              <article className="rv-feature-card" key={title}>
                <h3>{title}</h3>
                <p className="rv-lead">{copy}</p>
              </article>
            ))}
          </div>
          <div className="rv-feature-row is-bottom">
            {bottomFeatures.map(([title, copy]) => (
              <article className="rv-feature-card" key={title}>
                <h3>{title}</h3>
                <p className="rv-lead">{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Smarter workflows */}
      <section className="rv-workflow" id="solutions">
        <div className="rv-workflow-bg">
          <div className="rv-workflow-head rv-container">
            <div className="rv-workflow-head-left">
              <Tag>From Project to BOQ</Tag>
              <h2 className="rv-h2">
                Create a project. Build a BOQ.
                <br />
                Send it to your client.
              </h2>
            </div>
            <div className="rv-workflow-head-right">
              <p className="rv-lead">
                Create a project, build a structured BOQ, and share it with your client—without rebuilding spreadsheets, chasing details, or spending
                hours formatting documents.
              </p>
              <a className="rv-btn rv-btn-dark" href="#how-it-works">
                <span className="rv-btn-dot" aria-hidden="true" />
                See How It Works
              </a>
            </div>
          </div>
          <div className="rv-workflow-shot rv-container" id="how-it-works">
            <img src="/assets/home/workflow-dashboard.png" alt="Settings and billing screen inside the product" loading="lazy" />
            <img className="rv-workflow-arrow" src="/assets/home/workflow-arrow.svg" alt="" aria-hidden="true" />
            <a className="rv-play" href="#demo" aria-label="Watch how it works">
              <svg viewBox="0 0 30 30" fill="currentColor" aria-hidden="true">
                <path d="M10 7.8c0-1.1 1.2-1.8 2.2-1.2l10.4 6.4c.9.6.9 1.9 0 2.4l-10.4 6.4c-1 .6-2.2-.1-2.2-1.2z" />
              </svg>
            </a>
          </div>
        </div>
        <div className="rv-workflow-points rv-container">
          {workflowPoints.map(([title, copy]) => (
            <div className="rv-point" key={title}>
              <img src="/assets/home/bulb.png" alt="" aria-hidden="true" />
              <div>
                <h3>{title}</h3>
                <p className="rv-lead">{copy}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Dark workflow */}
      <section className="rv-dark" aria-label="Built for your workflow">
        <div className="rv-dark-frame rv-container">
          <aside className="rv-dark-index">
            <DarkWorkflowIndex items={darkBlocks.map(({ id, label }) => ({ id, label }))} />
          </aside>
          <div>
            {darkBlocks.map((block) => (
              <article className="rv-dark-block" id={block.id} key={block.id}>
                <div className="rv-dark-title">
                  <h3>
                    {block.title[0]}
                    <br />
                    {block.title[1]}
                  </h3>
                  <p>{block.copy}</p>
                </div>
                <div className="rv-dark-media">
                  <img src={block.image} alt={block.alt} loading="lazy" />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Integrations */}
      <IntegrationsSection
        tag="Works With Your Workflow"
        title="Connect your platforms"
        text="Connect the tools you already use to capture leads, communicate with clients, and collect payments."
      />

      {/* Pricing */}
      <section className="rv-pricing rv-container" id="pricing">
        <div className="rv-section-head">
          <Tag>Simple Pricing</Tag>
          <h2 className="rv-h2">
            Start free. Upgrade when
            <br />
            your business is ready.
          </h2>
          <p className="rv-lead">Choose the plan that fits your studio today, with room to grow as your projects and team expand.</p>
        </div>
        <HomePricing />
      </section>

      {/* Testimonials */}
      <section className="rv-testimonials" id="insights">
        <div className="rv-container">
          <div className="rv-section-head">
            <Tag>Loved by Design Businesses</Tag>
            <h2 className="rv-h2">Built for the way interior design businesses work</h2>
            <p className="rv-lead">
              See how design studios and business owners use RVYO to bring clarity to their projects, clients, and operations.
            </p>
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

      {/* CTA */}
      <CtaBand
        title="Bring clarity to your interior design business."
        text="Manage leads, BOQs, costs, projects, invoices, and client communication in one connected platform."
      />

      <SiteFooter onHome />
    </main>
  );
}
