import type { Metadata } from "next";
import { MarketSnapshot } from "@/components/site/Markets";
import {
  CtaSection,
  FeatureCards,
  PlansSection,
  ServicesGrid,
} from "@/components/site/Sections";
import styles from "@/components/site/site.module.css";

export const metadata: Metadata = { title: "Services" };

export default function ServicesPage() {
  return (
    <>
      <section className={styles.pageHero}>
        <div className={styles.container}>
          <span className={styles.pill}>Services</span>
          <h1 className={styles.heroTitle}>
            One platform, <span className={styles.gradientText}>every market</span>.
          </h1>
          <p className={styles.heroCopy}>
            Explore the ways you can invest with Tradewithbitbay.
          </p>
        </div>
      </section>

      <section className={styles.section} style={{ paddingTop: 20 }}>
        <div className={styles.container}>
          <ServicesGrid detailed />
          <div id="markets" style={{ scrollMarginTop: 120 }}>
            <FeatureCards />
          </div>
        </div>
      </section>

      <MarketSnapshot />
      <PlansSection />
      <CtaSection />
    </>
  );
}
