import type { Metadata } from "next";
import styles from "@/components/site/site.module.css";

export const metadata: Metadata = { title: "Terms, Privacy & Cookies" };

export default function LegalPage() {
  return (
    <>
      <section className={styles.pageHero}>
        <div className={styles.container}>
          <span className={styles.pill}>Legal</span>
          <h1 className={styles.heroTitle}>Terms, privacy &amp; cookies</h1>
        </div>
      </section>
      <section className={styles.section} style={{ paddingTop: 10 }}>
        <div className={`${styles.container}`}>
          <div className={styles.prose}>
            <h2 id="terms">Terms of use</h2>
            <p>
              By creating an account you agree to provide accurate information
              and to keep your password confidential. Deposit and withdrawal
              requests are subject to review and may be approved or declined.
              Investing involves risk, returns are not guaranteed, and nothing
              on this website is financial advice.
            </p>

            <h2 id="privacy">Privacy</h2>
            <p>
              When you register we store your username, full name, email
              address, phone number, country, optional referral ID and chosen
              security question. Your password and security answer are stored
              only as salted hashes. Messages sent through the contact form are
              stored so our team can reply. We use this information to run your
              account and respond to you, and we do not sell it.
            </p>

            <h2 id="cookies">Cookies</h2>
            <p>
              We set one essential cookie, <code>twb_session</code>, to keep you
              signed in. It is signed, HTTP-only and expires after seven days or
              when you sign out. Your light or dark theme choice is saved in your
              browser&apos;s local storage. We do not use advertising or
              tracking cookies.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
