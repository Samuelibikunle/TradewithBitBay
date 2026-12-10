import Link from "next/link";
import { MarketSnapshot } from "@/components/site/Markets";
import {
  CtaSection,
  FeatureCards,
  PlansSection,
  ServicesGrid,
  TrustBand,
} from "@/components/site/Sections";
import styles from "@/components/site/site.module.css";

export default function HomePage() {
  return (
    <>
      <section className={styles.hero}>
        <div className={styles.container}>
          <span className={styles.pill}>Multi-asset investing</span>
          <h1 className={styles.heroTitle}>
            Invest in <span className={styles.gradientText}>global markets</span>,
            <br />
            crypto &amp; stocks in one place.
          </h1>
          <p className={styles.heroCopy}>
            Automated portfolios, copy trading and curated investment plans — a
            modern platform experience built around you.
          </p>
          <div className={styles.heroButtons}>
            <Link href="/register" className={`${styles.gradientButton} ${styles.large}`}>
              Create Free Account →
            </Link>
            <Link href="/services" className={`${styles.ghostButton} ${styles.large}`}>
              Explore Services
            </Link>
          </div>
          <FeatureCards />
        </div>
      </section>

      <TrustBand />
      <MarketSnapshot />

      <section className={`${styles.section} ${styles.sectionAlt}`}>
        <div className={styles.container}>
          <h2 className={styles.sectionTitle}>Our services</h2>
          <p className={styles.sectionSub}>
            Everything you need to build and manage a portfolio.
          </p>
          <ServicesGrid />
        </div>
      </section>

      <PlansSection />
      <CtaSection />
    </>
  );
}
