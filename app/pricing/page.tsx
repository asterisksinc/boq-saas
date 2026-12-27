import { Sparkles } from "lucide-react";
import styles from "./pricing.module.css";
import { MarketingFooter, MarketingNav } from "@/components/MarketingChrome";

const plans = [
  {
    name: "Pro",
    description: "For teams of up to 10 users.",
    price: "₹1,499",
    yearly: "or ₹9,999 / year",
    features: ["1–10 users"],
  },
  {
    name: "Enterprise",
    description: "For teams of 10 to 30 users.",
    price: "₹2,799",
    yearly: "or ₹18,999 / year",
    features: ["10–30 users", "₹999 / user / year"],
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
        <div className={styles.planGrid}>{plans.map(plan => <article className={styles.plan} key={plan.name}><div><h2><Sparkles />{plan.name}</h2><p>{plan.description}</p></div><div className={styles.planBody}><strong>{plan.price}</strong><small>/ month</small><p>{plan.yearly}</p><ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul></div><a href="/register">Get Started</a></article>)}</div>
        <div className={styles.pattern} />
      </div>
    </section>

    <MarketingFooter />
  </main>;
}
