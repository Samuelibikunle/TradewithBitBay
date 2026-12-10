import type { Metadata } from "next";
import { Icon, type IconName } from "@/components/Icon";
import { CtaSection, TrustBand } from "@/components/site/Sections";
import styles from "@/components/site/site.module.css";

export const metadata: Metadata = { title: "About" };

const pillars: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "target",
    title: "Our mission",
    text: "To make investing in global markets, crypto and stocks simple and understandable, with a clear view of your account at every step.",
  },
  {
    icon: "eye",
    title: "Our approach",
    text: "One account for every asset class, straightforward plans, and requests you can track from submission to approval.",
  },
  {
    icon: "shieldCheck",
    title: "Our commitment",
    text: "Protecting your account and your information, being upfront about risk, and giving you support when you need it.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className={styles.pageHero}>
        <div className={styles.container}>
          <span className={styles.pill}>About us</span>
          <h1 className={styles.heroTitle}>
            Investing, made <span className={styles.gradientText}>clear</span>.
          </h1>
          <p className={styles.heroCopy}>
            Tradewithbitbay brings stocks, crypto, copy trading and managed
            plans together in one place, so you can see and manage everything
            from a single dashboard.
          </p>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.container}>
          <div className={styles.grid3}>
            {pillars.map((p) => (
              <div key={p.title} className={`${styles.card} ${styles.infoCard}`}>
                <span className={styles.iconTile}>
                  <Icon name={p.icon} />
                </span>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <TrustBand />
      <CtaSection />
    </>
  );
}
