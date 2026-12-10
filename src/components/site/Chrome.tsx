import Link from "next/link";
import { Brand } from "../Brand";
import styles from "./site.module.css";

const footerColumns = [
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/services", label: "Services" },
      { href: "/contact", label: "Contact" },
      { href: "/legal#terms", label: "Terms" },
    ],
  },
  {
    title: "Products",
    links: [
      { href: "/services#trading", label: "Trading" },
      { href: "/services#investment", label: "Investment" },
      { href: "/services#crypto", label: "Crypto" },
      { href: "/services#markets", label: "Stocks" },
    ],
  },
  {
    title: "Support",
    links: [
      { href: "/contact", label: "Help Center" },
      { href: "/contact#faq", label: "FAQ" },
      { href: "/legal#privacy", label: "Privacy" },
      { href: "/legal#cookies", label: "Cookies" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.footerTop}>
          <div className={styles.footerAbout}>
            <Brand stacked />
            <p>
              A multi-asset investment &amp; trading platform — investment plans,
              copy trading and portfolio management in one place.
            </p>
          </div>
          {footerColumns.map((column) => (
            <div key={column.title} className={styles.footerCol}>
              <h4>{column.title}</h4>
              <ul>
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className={styles.disclosure}>
          <strong>Risk warning:</strong> Investing involves risk, including the
          possible loss of the money you invest. The value of investments and
          any income from them can go down as well as up, and returns are not
          guaranteed. Past performance is not a reliable indicator of future
          results. Cryptocurrencies are highly volatile. Nothing on this website
          is financial advice; only invest what you can afford to lose.
        </p>
        <div className={styles.footerBottom}>
          <span>© {new Date().getFullYear()} Tradewithbitbay. All rights reserved.</span>
          <span>Investing involves risk.</span>
        </div>
      </div>
    </footer>
  );
}
