"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import styles from "./portal.module.css";
import { Icon, type IconName } from "./Icon";
import { Brand } from "./Brand";
import { useTheme } from "./useTheme";
import {
  countries,
  initials,
  isCredit,
  money,
  typeLabel,
  type Transaction,
  type User,
} from "@/lib/client";
import {
  ActiveInvestments,
  Affiliate,
  CryptoMarket,
  DepositView,
  HistoryView,
  InvestmentHub,
  ReturnsHistory,
  StockInvest,
  StockMarket,
  TransferView,
  WithdrawView,
} from "./portal/Views";
import {
  CopyHistory,
  LaunchLists,
  ListingsAdmin,
  ProductLaunch,
  WalletView,
} from "./portal/Products";
import { RealManagement } from "./portal/RealManagement";
import { Overview } from "./portal/Overview";

type NavItem = { id: string; label: string; icon: IconName };
type NavGroup = { title: string; items: NavItem[] };

const clientNav: NavGroup[] = [
  {
    title: "Main",
    items: [
      { id: "overview", label: "Portfolio Overview", icon: "home" },
      { id: "settings", label: "Account Settings", icon: "user" },
    ],
  },
  {
    title: "Finance",
    items: [
      { id: "fund", label: "Fund Account", icon: "download" },
      { id: "withdraw", label: "Withdraw Funds", icon: "upload" },
      { id: "wallet", label: "Connect Wallet", icon: "scan" },
      { id: "history", label: "Transaction History", icon: "history" },
      { id: "transfer", label: "Internal Transfer", icon: "send" },
    ],
  },
  {
    title: "Investments",
    items: [
      { id: "options", label: "Investment options", icon: "briefcase" },
      { id: "stockInvest", label: "Stock Investment", icon: "trending" },
      { id: "stockMarket", label: "Stock Market", icon: "trending" },
      { id: "crypto", label: "Crypto Trading", icon: "bitcoin" },
      { id: "copy", label: "Copy Trading", icon: "users" },
      { id: "copyHistory", label: "Copy Trading History", icon: "users" },
      { id: "bot", label: "Bot Trading", icon: "bot" },
      { id: "staking", label: "Crypto Staking", icon: "coins" },
      { id: "active", label: "Active Investments", icon: "folder" },
      { id: "returns", label: "Returns History", icon: "trending" },
    ],
  },
  {
    title: "Services",
    items: [{ id: "affiliate", label: "Affiliate Program", icon: "users" }],
  },
];

const adminNav: NavGroup[] = [
  {
    title: "Administration",
    items: [
      { id: "real", label: "Real Management", icon: "briefcase" },
      { id: "pending", label: "Pending Requests", icon: "clock" },
      { id: "all", label: "All Transactions", icon: "history" },
      { id: "messages", label: "Contact Messages", icon: "mail" },
      { id: "listings", label: "Traders & Bots", icon: "users" },
      { id: "waitlist", label: "Launch Lists", icon: "bell" },
    ],
  },
];

const allItems = [...clientNav, ...adminNav].flatMap((group) => group.items);

export type PortalProps = {
  user: User;
  transactions: Transaction[];
  busy: boolean;
  error: string;
  notice: string;
  clearFeedback: () => void;
  referrals: number;
  onRequest: (type: Transaction["type"], form: FormData) => Promise<boolean>;
  onTransfer: (form: FormData) => Promise<boolean>;
  onReview: (id: string, status: "approved" | "rejected") => void;
  onSaveProfile: (form: FormData) => Promise<boolean>;
  onChangePassword: (form: FormData) => Promise<boolean>;
  onRefresh: () => void;
  onLogout: () => void;
};

export function Portal(props: PortalProps) {
  const { user, transactions, clearFeedback, onRefresh } = props;
  const isAdmin = user.role === "admin";
  const nav = isAdmin ? adminNav : clientNav;
  const [view, setView] = useState(isAdmin ? "pending" : "overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menu, setMenu] = useState<"" | "account" | "bell">("");
  const [chatOpen, setChatOpen] = useState(false);
  const { theme, toggle: toggleTheme } = useTheme();
  const topbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (event: MouseEvent) => {
      if (!topbarRef.current?.contains(event.target as Node)) setMenu("");
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  function go(id: string) {
    setView(id);
    setSidebarOpen(false);
    setMenu("");
    clearFeedback();
    onRefresh();
    window.scrollTo({ top: 0 });
  }

  const current = allItems.find((item) => item.id === view);
  const notices = (user.notifications ?? []).slice(0, 5);
  const unread = (user.notifications ?? []).filter((n) => !n.read).length;
  const notifications = transactions.slice(0, notices.length ? 3 : 6);
  const pendingCount = transactions.filter((t) => t.status === "pending").length;

  return (
    <div className={styles.shell}>
      <aside
        className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ""}`}
      >
        <div className={styles.sidebarHead}>
          <Brand />
          <button
            className={styles.iconButtonPlain}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className={styles.sidebarScroll}>
          <div className={styles.profileCard}>
            <div className={styles.avatarLarge}>
              {initials(user.name)}
              <span className={styles.onlineDot} />
            </div>
            <strong>{user.name}</strong>
            <span className={styles.onlinePill}>
              {isAdmin ? "administrator" : "online"}
            </span>
            {!isAdmin && (
              <div className={styles.balanceBox}>
                <span className={styles.balanceIcon}>
                  <Icon name="wallet" size={18} />
                </span>
                <div>
                  <span>Balance</span>
                  <strong>{money(user.balance)}</strong>
                </div>
              </div>
            )}
          </div>

          <nav>
            {nav.map((group) => (
              <div key={group.title} className={styles.navGroup}>
                <p className={styles.navTitle}>{group.title}</p>
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    className={`${styles.navItem} ${view === item.id ? styles.navActive : ""}`}
                    onClick={() => go(item.id)}
                  >
                    <Icon name={item.icon} />
                    <span>{item.label}</span>
                    {item.id === "pending" && pendingCount > 0 && (
                      <span className={styles.navBadge}>{pendingCount}</span>
                    )}
                  </button>
                ))}
              </div>
            ))}
            <div className={styles.navGroup}>
              <button className={styles.navItem} onClick={props.onLogout}>
                <Icon name="logout" />
                <span>Sign out</span>
              </button>
            </div>
          </nav>

          {!isAdmin && (
          <div className={styles.helpCard}>
            <div className={styles.helpTop}>
              <span className={styles.helpIcon}>
                <Icon name="lifebuoy" />
              </span>
              <div>
                <strong>Need Help?</strong>
                <span>Our support team is available 24/7</span>
              </div>
            </div>
            <button
              className={styles.helpButton}
              onClick={() => {
                setChatOpen(true);
                setSidebarOpen(false);
              }}
            >
              <Icon name="chat" size={16} /> Contact Support
            </button>
          </div>
          )}
        </div>
      </aside>
      {sidebarOpen && (
        <div
          className={styles.scrim}
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className={styles.main}>
        <header className={styles.topbar} ref={topbarRef}>
          <div className={styles.topbarLeft}>
            <button
              className={`${styles.iconButton} ${styles.menuButton}`}
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Icon name="menu" />
            </button>
            <div>
              <p className={styles.kicker}>{current?.label ?? "Overview"}</p>
              <p className={styles.welcome}>
                Welcome back, {user.username || user.name}
              </p>
            </div>
          </div>
          <div className={styles.topbarRight}>
            <button
              className={styles.iconButton}
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            >
              <Icon
                name={theme === "dark" ? "sun" : "moon"}
                className={theme === "dark" ? styles.sunIcon : undefined}
              />
            </button>
            <div className={styles.menuAnchor}>
              <button
                className={styles.iconButton}
                onClick={() => {
                  const opening = menu !== "bell";
                  setMenu(opening ? "bell" : "");
                  if (opening && unread > 0) {
                    void fetch("/api/notifications", { method: "POST" }).then(onRefresh);
                  }
                }}
                aria-label="Notifications"
                aria-expanded={menu === "bell"}
              >
                <Icon name="bell" />
                {(pendingCount > 0 || unread > 0) && <span className={styles.bellDot} />}
              </button>
              {menu === "bell" && (
                <div className={`${styles.dropdown} ${styles.bellMenu}`}>
                  <p className={styles.dropdownTitle}>Notifications</p>
                  {notices.map((n) => (
                    <div key={n.id} className={styles.notification}>
                      <StatusDot status={n.read ? "approved" : "pending"} />
                      <div>
                        <strong>{n.title}</strong>
                        <span>{n.text}</span>
                        <span>{new Date(n.date).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                  {notifications.length ? (
                    notifications.map((t) => (
                      <div key={t.id} className={styles.notification}>
                        <StatusDot status={t.status} />
                        <div>
                          <strong>
                            {isAdmin && t.name ? `${t.name} · ` : ""}
                            {typeLabel[t.type]} of {money(t.amount)}
                          </strong>
                          <span>
                            {t.status === "pending"
                              ? "Awaiting review"
                              : capitalize(t.status)}{" "}
                            · {t.date}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className={styles.dropdownEmpty}>
                      You&apos;re all caught up.
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className={styles.menuAnchor}>
              <button
                className={styles.accountPill}
                onClick={() => setMenu(menu === "account" ? "" : "account")}
                aria-expanded={menu === "account"}
              >
                <span className={styles.avatarSmall}>
                  {initials(user.name).toUpperCase()}
                </span>
                <span className={styles.accountText}>
                  <strong>{user.username || user.name}</strong>
                  <span>{isAdmin ? "Administrator" : "Account settings"}</span>
                </span>
                <Icon name="chevron" size={16} />
              </button>
              {menu === "account" && (
                <div className={styles.dropdown}>
                  <div className={styles.dropdownUser}>
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                  </div>
                  {!isAdmin && (
                    <button
                      className={styles.dropdownItem}
                      onClick={() => go("settings")}
                    >
                      <Icon name="user" size={18} /> Account settings
                    </button>
                  )}
                  <button
                    className={styles.dropdownItem}
                    onClick={props.onLogout}
                  >
                    <Icon name="logout" size={18} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className={styles.content}>
          <View {...props} view={view} go={go} openChat={() => setChatOpen(true)} />
        </main>

        <footer className={styles.footer}>
          All Rights Reserved © TradeWithBitbay {new Date().getFullYear()}
        </footer>
      </div>

      {chatOpen && !isAdmin && (
        <SupportPanel user={user} onClose={() => setChatOpen(false)} />
      )}
      {!isAdmin && (
        <button
          className={styles.chatButton}
          onClick={() => setChatOpen(!chatOpen)}
          aria-expanded={chatOpen}
        >
          <span>Chat</span>
          <span className={styles.chatBubble}>
            <Icon name="chat" size={22} />
          </span>
        </button>
      )}
    </div>
  );
}

/** Company support address shown in the chat panel. */
const supportEmail =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "bitbayalertsignal@gmail.com";

/** Chat panel: send a message to the admin inbox, or email the company. */
function SupportPanel({ user, onClose }: { user: User; onClose: () => void }) {
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"" | "sending" | "sent">("");
  const [error, setError] = useState("");
  const subject = `Support request from ${user.username || user.name}`;

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!message.trim()) return;
    setState("sending");
    setError("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: user.name,
          email: user.email,
          subject: `Support chat · @${user.username || user.name}`,
          message: message.trim(),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not send your message.");
      setMessage("");
      setState("sent");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not send your message.");
      setState("");
    }
  }

  return (
    <div className={styles.chatPanel} role="dialog" aria-label="Support">
      <div className={styles.chatHead}>
        <strong>Support</strong>
        <button
          className={styles.iconButtonPlain}
          onClick={onClose}
          aria-label="Close support"
        >
          <Icon name="close" size={18} />
        </button>
      </div>
      {state === "sent" ? (
        <div className={styles.chatSent}>
          <Icon name="check" size={22} />
          <p>
            Message sent. Our team will reply to <b>{user.email}</b> as soon as
            possible.
          </p>
          <button className={styles.chatLink} onClick={() => setState("")}>
            Send another message
          </button>
        </div>
      ) : (
        <form className={styles.chatForm} onSubmit={send}>
          <p>Having a problem? Tell us what happened and we&apos;ll get back to you by email.</p>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Describe your issue…"
            rows={4}
            maxLength={4000}
            required
          />
          {error && <span className={styles.chatError}>{error}</span>}
          <button className={styles.chatSend} disabled={state === "sending" || !message.trim()}>
            <Icon name="send" size={16} /> {state === "sending" ? "Sending…" : "Send message"}
          </button>
        </form>
      )}
      <div className={styles.chatEmail}>
        <span>Or email us directly</span>
        <a href={`mailto:${supportEmail}?subject=${encodeURIComponent(subject)}`}>
          <Icon name="mail" size={16} /> {supportEmail}
        </a>
      </div>
    </div>
  );
}

function View(
  props: PortalProps & {
    view: string;
    go: (id: string) => void;
    openChat: () => void;
  },
) {
  const { view, transactions, go } = props;

  switch (view) {
    case "overview":
      return <Overview {...props} />;
    case "active":
      return <ActiveInvestments {...props} />;
    case "history":
      return <HistoryView {...props} />;
    case "fund":
      return <DepositView {...props} />;
    case "withdraw":
      return <WithdrawView {...props} />;
    case "transfer":
      return <TransferView {...props} />;
    case "stockInvest":
      return <StockInvest {...props} />;
    case "stockMarket":
      return <StockMarket {...props} />;
    case "crypto":
      return <CryptoMarket {...props} />;
    case "returns":
      return <ReturnsHistory {...props} />;
    case "wallet":
      return <WalletView {...props} />;
    case "copy":
      return <ProductLaunch {...props} product="copy" />;
    case "copyHistory":
      return <CopyHistory {...props} />;
    case "bot":
      return <ProductLaunch {...props} product="bot" />;
    case "listings":
      return <ListingsAdmin />;
    case "real":
      return <RealManagement {...props} />;
    case "waitlist":
      return <LaunchLists />;
    case "affiliate":
      return <Affiliate {...props} />;
    case "settings":
      return <Settings {...props} />;
    case "options":
      return <InvestmentHub {...props} />;
    case "pending": {
      const pending = transactions.filter((t) => t.status === "pending");
      return (
        <section>
          <SectionHeading
            title="Pending Requests"
            sub={`Awaiting review // records ${pad(pending.length)}`}
          />
          <Feedback error={props.error} notice={props.notice} />
          <div className={styles.tableCard}>
            {pending.length ? (
              <div className={styles.tableScroll}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Client</th>
                      <th>Type</th>
                      <th className={styles.right}>Amount</th>
                      <th className={styles.right}>Review</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pending.map((t) => (
                      <tr key={t.id}>
                        <td>{t.date}</td>
                        <td>{t.name}</td>
                        <td>
                          {typeLabel[t.type]}
                          {(t.method || t.detail) && (
                            <span className={styles.subtle}>
                              {[t.method, t.detail].filter(Boolean).join(" · ")}
                            </span>
                          )}
                        </td>
                        <td className={styles.right}>{money(t.amount)}</td>
                        <td className={styles.right}>
                          <div className={styles.reviewButtons}>
                            <button
                              className={styles.approve}
                              onClick={() => props.onReview(t.id, "approved")}
                            >
                              <Icon name="check" size={16} /> Approve
                            </button>
                            <button
                              className={styles.reject}
                              onClick={() => props.onReview(t.id, "rejected")}
                            >
                              <Icon name="x" size={16} /> Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyTable text="No requests are waiting for review" />
            )}
          </div>
        </section>
      );
    }
    case "messages":
      return <Messages />;
    case "all":
      return (
        <Ledger
          title="All Transactions"
          transactions={transactions}
          total={transactions.length}
          showClient
        />
      );
    default: {
      const item = allItems.find((entry) => entry.id === view);
      return (
        <div className={styles.emptyCard}>
          <span className={styles.emptyIcon}>
            <Icon name={item?.icon ?? "grid"} size={40} />
          </span>
          <h2>{item?.label ?? "Unavailable"}</h2>
          <p>
            This section isn&apos;t available yet. It will appear here once it
            has been set up for your account.
          </p>
          <button className={styles.primaryButton} onClick={() => go("overview")}>
            <Icon name="home" size={18} /> Back to overview
          </button>
        </div>
      );
    }
  }
}

type ContactMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  date: string;
};

function Messages() {
  const [messages, setMessages] = useState<ContactMessage[] | null>(null);
  useEffect(() => {
    let active = true;
    async function load() {
      const response = await fetch("/api/admin/messages");
      const data = response.ok ? await response.json() : { messages: [] };
      if (active) setMessages(data.messages);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section>
      <SectionHeading
        title="Contact Messages"
        sub={`From the contact page // records ${pad(messages?.length ?? 0)}`}
      />
      {messages === null ? null : messages.length ? (
        <div className={styles.messageList}>
          {messages.map((m) => (
            <article key={m.id} className={styles.messageCard}>
              <header>
                <div>
                  <strong>{m.subject}</strong>
                  <span>
                    {m.name} · <a href={`mailto:${m.email}`}>{m.email}</a>
                  </span>
                </div>
                <time>{new Date(m.date).toLocaleString()}</time>
              </header>
              <p>{m.message}</p>
            </article>
          ))}
        </div>
      ) : (
        <div className={styles.tableCard}>
          <EmptyTable text="No messages yet" />
        </div>
      )}
    </section>
  );
}


function SectionHeading({
  title,
  sub,
  action,
}: {
  title: string;
  sub: string;
  action?: ReactNode;
}) {
  return (
    <div className={styles.sectionHeading}>
      <div>
        <h2>{title}</h2>
        <p>
          <span className={styles.dot} /> {sub}
        </p>
      </div>
      {action}
    </div>
  );
}

function Ledger({
  title,
  transactions,
  total,
  action,
  showClient = false,
}: {
  title: string;
  transactions: Transaction[];
  total: number;
  action?: ReactNode;
  showClient?: boolean;
}) {
  return (
    <section>
      <SectionHeading
        title={title}
        sub={`System status: nominal // records ${pad(total)}`}
        action={action}
      />
      <div className={styles.tableCard}>
        <span className={styles.cornerTop} />
        <span className={styles.cornerBottom} />
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Index / Date</th>
                <th className={styles.center}>Details</th>
                <th className={styles.right}>Amount</th>
              </tr>
            </thead>
            {transactions.length > 0 && (
              <tbody>
                {transactions.map((t, index) => (
                  <tr key={t.id}>
                    <td>
                      <span className={styles.index}>#{pad(index + 1)}</span>
                      <span className={styles.date}>{t.date}</span>
                    </td>
                    <td className={styles.center}>
                      <span className={styles.details}>
                        {showClient && t.name ? `${t.name} · ` : ""}
                        {typeLabel[t.type]}
                        {t.detail && t.type !== "withdrawal" ? ` · ${t.detail.replace(/^\w+: /, "")}` : ""}
                      </span>
                      <span className={`${styles.status} ${styles[t.status]}`}>
                        {t.status}
                      </span>
                    </td>
                    <td
                      className={`${styles.right} ${styles.amount} ${isCredit(t.type) ? styles.credit : styles.debit}`}
                    >
                      {isCredit(t.type) ? "+" : "−"}
                      {money(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
        {!transactions.length && (
          <EmptyTable text="No data sequences found in ledger" />
        )}
      </div>
    </section>
  );
}

function EmptyTable({ text }: { text: string }) {
  return (
    <div className={styles.emptyTable}>
      <span className={styles.dashedBox} />
      <p>{text}</p>
    </div>
  );
}

function Settings(props: PortalProps) {
  const { user, busy, error, notice, onSaveProfile, onChangePassword } = props;
  return (
    <section>
      <SectionHeading title="Account Settings" sub="Profile // security" />
      <Feedback error={error} notice={notice} />
      <div className={styles.settingsGrid}>
        <form
          className={styles.formCard}
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            void onSaveProfile(new FormData(event.currentTarget));
          }}
        >
          <h3>Profile</h3>
          <div className={styles.twoCol}>
            <Field label="Username">
              <input value={user.username} disabled readOnly />
            </Field>
            <Field label="Email address">
              <input value={user.email} disabled readOnly />
            </Field>
          </div>
          <Field label="Full name">
            <input name="name" defaultValue={user.name} required />
          </Field>
          <div className={styles.twoCol}>
            <Field label="Phone number">
              <input
                name="phone"
                type="tel"
                defaultValue={user.phone ?? ""}
                required
              />
            </Field>
            <Field label="Country">
              <select name="country" defaultValue={user.country} required>
                {!countries.includes(user.country) && user.country && (
                  <option>{user.country}</option>
                )}
                {countries.map((country) => (
                  <option key={country}>{country}</option>
                ))}
              </select>
            </Field>
          </div>
          <button className={styles.primaryButton} disabled={busy}>
            Save changes
          </button>
        </form>

        <form
          className={styles.formCard}
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            const form = event.currentTarget;
            void onChangePassword(new FormData(form)).then((ok) => {
              if (ok) form.reset();
            });
          }}
        >
          <h3>Change password</h3>
          <Field label="Current password">
            <input
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
            />
          </Field>
          <Field label="New password">
            <input
              name="newPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </Field>
          <Field label="Confirm new password">
            <input
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </Field>
          <button className={styles.primaryButton} disabled={busy}>
            <Icon name="lock" size={18} /> Update password
          </button>
        </form>
      </div>
    </section>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Feedback({ error, notice }: { error: string; notice: string }) {
  if (!error && !notice) return null;
  return (
    <div
      className={error ? styles.error : styles.notice}
      role={error ? "alert" : "status"}
    >
      {error || notice}
    </div>
  );
}

function StatusDot({ status }: { status: Transaction["status"] }) {
  return <span className={`${styles.statusDot} ${styles[`dot_${status}`]}`} />;
}

const pad = (value: number) => String(value).padStart(2, "0");
const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
