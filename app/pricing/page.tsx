import styles from "./pricing.module.css";
import { MarketingFooter, MarketingNav } from "@/components/MarketingChrome";

function Tag({ children }: { children: React.ReactNode }) {
  return <span className={styles.tag}><i />{children}</span>;
}

export default function PricingPage() {
  return <main className={`${styles.page} rvyo-page`}>
    <MarketingNav current="Pricing" />
    <section className={styles.hero}>
      <div className={styles.heroRail}>
        <div className={styles.heroCopy}><Tag>RVYO Pricing</Tag><h1>Plans for Interior<br />Design Teams</h1><p>RVYO brings leads, projects, BOQs, costs and invoices<br />into one connected platform.</p></div>
        <div className={styles.pattern} />
      </div>
    </section>

    <MarketingFooter />
  </main>;
}
