import type { ReactNode } from "react";
import { Brand } from "../Brand";
import { Icon, type IconName } from "../Icon";
import { ChatWidget } from "./ChatWidget";
import { SiteHeader } from "./SiteHeader";
import site from "./site.module.css";
import styles from "./auth.module.css";

const points: { icon: IconName; title: string; text: string }[] = [
  { icon: "shieldCheck", title: "Secure accounts", text: "Hashed passwords + signed sessions" },
  { icon: "chartLine", title: "Clear activity", text: "Track every request and its status" },
  { icon: "users", title: "Expert support", text: "We're here when you need us" },
];

export function AuthShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className={site.site}>
      <SiteHeader variant="auth" />
      <div className={styles.page}>
        <aside className={styles.aside}>
          <div>
            <Brand />
            <h1>{title}</h1>
            <p>{intro}</p>
            <div className={styles.points}>
              {points.map((p) => (
                <div key={p.title} className={styles.point}>
                  <span className={site.iconTile}>
                    <Icon name={p.icon} />
                  </span>
                  <div>
                    <strong>{p.title}</strong>
                    <span>{p.text}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
        <main className={styles.main}>{children}</main>
      </div>
      <ChatWidget />
    </div>
  );
}
