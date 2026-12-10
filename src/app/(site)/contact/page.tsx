import type { Metadata } from "next";
import { Icon, type IconName } from "@/components/Icon";
import { ContactForm } from "@/components/site/ContactForm";
import styles from "@/components/site/site.module.css";

export const metadata: Metadata = { title: "Contact" };

const channels: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "mail",
    title: "Message us",
    text: "Use the form and our team will reply to your email address.",
  },
  {
    icon: "chatSquare",
    title: "Live chat",
    text: "Coming soon. Until then, the contact form is the fastest way to reach us.",
  },
  {
    icon: "lifebuoy",
    title: "Help center",
    text: "Many common questions are answered in the FAQ below.",
  },
];

const faqs = [
  {
    q: "How do I open an account?",
    a: "Select Create Account, fill in your details and choose a security question. Your dashboard opens as soon as registration is complete.",
  },
  {
    q: "How do deposits and withdrawals work?",
    a: "Submit a request from Fund Account or Withdraw Funds in your dashboard. Each request is reviewed by our team, and your balance updates once it is approved. You can follow the status in your transaction history.",
  },
  {
    q: "Are returns guaranteed?",
    a: "No. All investing carries risk, and the value of your investments can go down as well as up. You could get back less than you put in.",
  },
  {
    q: "How is my account protected?",
    a: "Passwords and security answers are stored as salted hashes, and your session is kept in a signed, HTTP-only cookie.",
  },
  {
    q: "How do I change my details or password?",
    a: "Open Account Settings in your dashboard to update your name, phone number, country or password.",
  },
];

export default function ContactPage() {
  return (
    <>
      <section className={styles.pageHero}>
        <div className={styles.container}>
          <span className={styles.pill}>Contact</span>
          <h1 className={styles.heroTitle}>
            We&apos;re here to <span className={styles.gradientText}>help</span>.
          </h1>
          <p className={styles.heroCopy}>
            Questions about your account or our services? Send us a message.
          </p>
        </div>
      </section>

      <section className={styles.section} style={{ paddingTop: 20 }}>
        <div className={`${styles.container} ${styles.contactGrid}`}>
          <div className={styles.contactInfo}>
            {channels.map((c) => (
              <div key={c.title} className={`${styles.card} ${styles.contactRow}`}>
                <span className={styles.iconTile}>
                  <Icon name={c.icon} />
                </span>
                <div>
                  <strong>{c.title}</strong>
                  <span>{c.text}</span>
                </div>
              </div>
            ))}
          </div>
          <ContactForm />
        </div>
      </section>

      <section id="faq" className={`${styles.section} ${styles.sectionAlt}`} style={{ scrollMarginTop: 90 }}>
        <div className={styles.container}>
          <h2 className={styles.sectionTitle}>Frequently asked questions</h2>
          <p className={styles.sectionSub}>Quick answers to common questions.</p>
          <div className={styles.faq}>
            {faqs.map((f) => (
              <details key={f.q} className={styles.card}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
