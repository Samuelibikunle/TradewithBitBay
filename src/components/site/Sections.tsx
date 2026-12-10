import Link from "next/link";
import { Icon, type IconName } from "../Icon";
import { money, plans } from "@/lib/client";
import styles from "./site.module.css";

const features: { icon: IconName; title: string; text: string }[] = [
  { icon: "chartLine", title: "Stocks", text: "Global equities" },
  { icon: "coinCircle", title: "Crypto", text: "BTC, ETH & more" },
  { icon: "copy", title: "Copy Trading", text: "Mirror experienced traders" },
  { icon: "bot", title: "Bot Trading", text: "Automated strategies" },
];

export function FeatureCards() {
  return (
    <div className={`${styles.grid4} ${styles.featureCards}`}>
      {features.map((f) => (
        <div key={f.title} className={`${styles.card} ${styles.featureCard}`}>
          <span className={styles.iconTile}>
            <Icon name={f.icon} />
          </span>
          <h3>{f.title}</h3>
          <p>{f.text}</p>
        </div>
      ))}
    </div>
  );
}

/** Statements here must stay true of the platform as built. */
const highlights: { icon: IconName; title: string; text: string; color: string }[] = [
  { icon: "lock", title: "Encrypted sessions", text: "Signed, HTTP-only cookies", color: "#f59e0b" },
  { icon: "shieldCheck", title: "Hashed passwords", text: "Salted scrypt hashing", color: "#60a5fa" },
  { icon: "check", title: "Reviewed requests", text: "Every deposit & withdrawal", color: "#22c55e" },
  { icon: "clock", title: "24/7 access", text: "Your account, any time", color: "#f97316" },
];

export function TrustBand() {
  return (
    <section className={`${styles.stats} ${styles.sectionAlt}`}>
      <div className={styles.container}>
        <div className={styles.statsRow}>
          {highlights.map((h) => (
            <div key={h.title} className={styles.highlight}>
              <span style={{ color: h.color }}>
                <Icon name={h.icon} size={26} />
              </span>
              <strong>{h.title}</strong>
              <span>{h.text}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export const services: {
  id: string;
  icon: IconName;
  title: string;
  points: string[];
  text: string;
}[] = [
  {
    id: "investment",
    icon: "wallet",
    title: "Investment Options",
    points: ["Curated plans", "Flexible terms", "Transparent tracking"],
    text: "Choose a plan that matches your budget and time horizon, then follow its progress from your dashboard.",
  },
  {
    id: "trading",
    icon: "copy",
    title: "Copy Trading",
    points: ["Follow experienced traders", "Auto-mirror", "Risk limits"],
    text: "Browse trader profiles and mirror their positions automatically, with limits you control.",
  },
  {
    id: "bots",
    icon: "bot",
    title: "Bot Trading",
    points: ["Automated strategies", "Rule-based logic", "Run 24/7"],
    text: "Run rule-based strategies around the clock without watching the charts yourself.",
  },
  {
    id: "crypto",
    icon: "stack",
    title: "Crypto & Staking",
    points: ["Major cryptocurrencies", "Stake eligible assets", "Simple swaps"],
    text: "Buy, hold and swap major cryptocurrencies, and stake eligible assets.",
  },
];

export function ServicesGrid({ detailed = false }: { detailed?: boolean }) {
  return (
    <div className={styles.grid4}>
      {services.map((s) => (
        <div key={s.id} id={s.id} className={`${styles.card} ${styles.serviceCard}`}>
          <span className={styles.iconTile}>
            <Icon name={s.icon} />
          </span>
          <h3>{s.title}</h3>
          {detailed && <p>{s.text}</p>}
          <ul>
            {s.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function PlansSection() {
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <h2 className={styles.sectionTitle}>Investment plans</h2>
        <p className={styles.sectionSub}>
          Choose the plan that fits your budget. Returns are not guaranteed and
          you could lose money.
        </p>
        <div className={styles.grid3}>
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`${styles.card} ${styles.planCard} ${plan.popular ? styles.planPopular : ""}`}
            >
              {plan.popular && <span className={styles.popularTag}>Most popular</span>}
              <h3>{plan.name}</h3>
              <span className={styles.planTag}>{plan.tag}</span>
              <p className={styles.planRate}>
                <strong>{plan.days}</strong> day term
              </p>
              <dl className={styles.planRows}>
                <div>
                  <dt>Minimum</dt>
                  <dd>{money(plan.min)}</dd>
                </div>
                <div>
                  <dt>Maximum</dt>
                  <dd>{money(plan.max)}</dd>
                </div>
                <div>
                  <dt>Duration</dt>
                  <dd>{plan.days} days</dd>
                </div>
              </dl>
              <Link
                href="/register"
                className={`${styles.gradientButton} ${styles.planButton}`}
              >
                Get started
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CtaSection() {
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.cta}>
          <h2>Ready to get started?</h2>
          <p>Create your account in minutes, or sign in to your dashboard.</p>
          <div className={styles.ctaButtons}>
            <Link href="/register" className={`${styles.gradientButton} ${styles.large}`}>
              Create Account
            </Link>
            <Link href="/login" className={`${styles.ghostButton} ${styles.large}`}>
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
