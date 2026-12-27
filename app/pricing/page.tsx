import { Sparkles } from "lucide-react";
import styles from "./pricing.module.css";
import { MarketingFooter, MarketingNav } from "@/components/MarketingChrome";

const plans = [
  {
    name: "Standard",
    description: "For companies getting their revenue operations off the ground.",
    price: "Free",
    features: ["Up to $5M in annual revenue", "Up to 100 active contracts", "24/7 AI Agent help", "All features of the Platform", "Community Help"],
  },
  {
    name: "Startup",
    description: "For companies ready to operationalize revenue and reporting.",
    price: "$100",
    popular: true,
    features: ["$5M–$20M in annual revenue", "Up to 500 active contracts", "24/7 AI Agent help", "All features of the Platform", "Community Help"],
  },
];

function Tag({ children }: { children: React.ReactNode }) {
  return <span className={styles.tag}><i />{children}</span>;
}

export default function PricingPage() {
  return <main className={`${styles.page} rvyo-page`}>
    <MarketingNav current="Pricing" />
    <section className={styles.hero}>
      <div className={styles.heroRail}>
        <div className={styles.heroCopy}><Tag>RVYO Pricing</Tag><h1>Plans for Interior<br />Design Teams</h1><p>RVYO brings leads, projects, BOQs, costs and invoices<br />into one connected platform.</p></div>
        <div className={styles.planGrid}>{plans.map(plan => <article className={`${styles.plan} ${plan.popular ? styles.popular : ""}`} key={plan.name}>{plan.popular && <span className={styles.popularLabel}><i />Most Popular Plan</span>}<div><h2><Sparkles />{plan.name}</h2><p>{plan.description}</p></div><div className={styles.planBody}><strong>{plan.price}</strong><small>/ month</small><ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul></div><a href="/register">{plan.popular ? "Get Started" : "Start free trial"}</a></article>)}</div>
        <div className={styles.pattern} />
      </div>
    </section>

    <MarketingFooter />
  </main>;
}
