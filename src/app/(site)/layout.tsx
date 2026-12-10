import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site/Chrome";
import { ChatWidget } from "@/components/site/ChatWidget";
import { Ticker } from "@/components/site/Markets";
import { SiteHeader } from "@/components/site/SiteHeader";
import styles from "@/components/site/site.module.css";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.site}>
      <Ticker />
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
      <ChatWidget />
    </div>
  );
}
