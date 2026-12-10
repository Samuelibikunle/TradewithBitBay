"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Brand } from "../Brand";
import { Icon } from "../Icon";
import { useTheme } from "../useTheme";
import styles from "./site.module.css";

export const siteLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ variant = "site" }: { variant?: "site" | "auth" }) {
  const pathname = usePathname();
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <header className={styles.header}>
      <div className={`${styles.container} ${styles.headerInner}`}>
        <Link href="/" aria-label="Tradewithbitbay home">
          <Brand />
        </Link>

        {variant === "site" && (
          <nav className={styles.nav} aria-label="Main">
            {siteLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={pathname === link.href ? styles.navActive : undefined}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        )}

        <div className={styles.headerActions} ref={menuRef}>
          <button
            className={styles.squareButton}
            onClick={toggle}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            <Icon name={theme === "dark" ? "moon" : "sun"} />
          </button>

          {variant === "auth" ? (
            pathname === "/login" ? (
              <Link href="/register" className={styles.ghostButton}>
                <span className={styles.longLabel}>Create Account</span>
                <span className={styles.shortLabel}>Sign up</span>
              </Link>
            ) : (
              <Link href="/login" className={styles.ghostButton}>
                Login
              </Link>
            )
          ) : (
            <>
              <Link
                href="/login"
                className={`${styles.ghostButton} ${styles.hideNarrow}`}
              >
                Login
              </Link>
              <Link
                href="/register"
                className={`${styles.gradientButton} ${styles.hideNarrow}`}
              >
                Create Account
              </Link>
              <button
                className={styles.squareButton}
                onClick={() => setOpen(!open)}
                aria-label="Quick menu"
                aria-expanded={open}
              >
                <Icon name="grid" />
              </button>
              {open && (
                <div className={styles.menu} onClick={() => setOpen(false)}>
                  {siteLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={styles.menuNavOnly}
                    >
                      {link.label}
                    </Link>
                  ))}
                  <span className={`${styles.menuDivider} ${styles.menuNavOnly}`} />
                  <Link href="/dashboard">
                    <Icon name="home" size={18} /> Dashboard
                  </Link>
                  <Link href="/login">
                    <Icon name="user" size={18} /> Login
                  </Link>
                  <Link href="/register">
                    <Icon name="arrowRight" size={18} /> Create account
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
