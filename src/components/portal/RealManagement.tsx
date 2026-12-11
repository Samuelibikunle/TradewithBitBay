"use client";

import { useEffect, useMemo, useState } from "react";
import { Feedback, Field } from "../Portal";
import { Icon } from "../Icon";
import { initials, money, typeLabel, type Transaction } from "@/lib/client";
import { Card, Empty, PageHead, Stat, type ViewProps } from "./Views";
import styles from "./views.module.css";
import own from "./products.module.css";
import mine from "./management.module.css";

type ManagedUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  phone?: string;
  country: string;
  balance: number;
  referralId?: string;
  createdAt?: string;
  suspended: boolean;
  wallets: number;
  referrals: number;
  pending: number;
  transactionCount: number;
  transactions: Transaction[];
};

type Filter = "all" | "active" | "suspended";

type Tab = "investments" | "clients";

/**
 * Admin "Real Management" page: oversee every client investment and what
 * clients pick, and manage the client accounts behind them.
 */
export function RealManagement(props: ViewProps) {
  const [tab, setTab] = useState<Tab>("investments");
  return (
    <div className={styles.stack}>
      <PageHead
        icon="briefcase"
        title="Real Management"
        sub="Client investments, what they pick, and the accounts behind them"
      />
      <div className={`${styles.tabs} ${mine.pageTabs}`} role="tablist">
        {(
          [
            { id: "investments", label: "Investments", icon: "trending" },
            { id: "clients", label: "Client accounts", icon: "users" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? styles.tabOn : ""}
            onClick={() => setTab(t.id)}
          >
            <span>
              <Icon name={t.icon} size={18} />
            </span>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "investments" ? (
        <Investments {...props} />
      ) : (
        <ClientAccounts onChanged={props.onRefresh} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Investments: every investment and what clients pick                 */
/* ------------------------------------------------------------------ */

const kinds = [
  { id: "all", label: "All" },
  { id: "Plan", label: "Plans" },
  { id: "Stock", label: "Stocks" },
  { id: "Crypto", label: "Crypto" },
  { id: "Copy", label: "Copy trading" },
  { id: "Bot", label: "Bots" },
] as const;

type Kind = (typeof kinds)[number]["id"];
type StatusFilter = "all" | Transaction["status"];

/** "Plan: Growth" → { kind: "Plan", name: "Growth" } */
function splitPick(detail?: string) {
  const match = /^(\w+): (.+)$/.exec(detail ?? "");
  return match ? { kind: match[1], name: match[2] } : { kind: "Other", name: detail || "Unspecified" };
}

const kindLabel = (kind: string) =>
  kinds.find((k) => k.id === kind)?.label.replace(/s$/, "") ?? kind;

function Investments({ transactions, onReview, error, notice }: ViewProps) {
  const [kind, setKind] = useState<Kind>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");

  const investments = transactions
    .filter((t) => t.type === "investment")
    .map((t) => ({ ...t, pick: splitPick(t.detail) }));

  const inKind = investments.filter((t) => kind === "all" || t.pick.kind === kind);
  const term = query.trim().toLowerCase();
  const rows = inKind.filter(
    (t) =>
      (status === "all" || t.status === status) &&
      (!term ||
        (t.name ?? "").toLowerCase().includes(term) ||
        t.pick.name.toLowerCase().includes(term)),
  );

  const approved = investments.filter((t) => t.status === "approved");
  const pending = investments.filter((t) => t.status === "pending");
  const sum = (list: { amount: number }[]) => list.reduce((s, t) => s + t.amount, 0);
  const investors = new Set(investments.filter((t) => t.status !== "rejected").map((t) => t.userId));

  // What clients pick: one row per plan / asset / listing.
  const groups = new Map<
    string,
    { kind: string; name: string; clients: Set<string>; count: number; approved: number; pending: number }
  >();
  for (const t of inKind) {
    if (t.status === "rejected") continue;
    const key = `${t.pick.kind}: ${t.pick.name}`;
    const group =
      groups.get(key) ??
      { kind: t.pick.kind, name: t.pick.name, clients: new Set<string>(), count: 0, approved: 0, pending: 0 };
    group.clients.add(t.userId);
    group.count += 1;
    if (t.status === "approved") group.approved += t.amount;
    else group.pending += t.amount;
    groups.set(key, group);
  }
  const picks = [...groups.values()].sort(
    (a, b) => b.approved + b.pending - (a.approved + a.pending),
  );
  const topTotal = picks[0] ? picks[0].approved + picks[0].pending : 0;

  return (
    <>
      <div className={styles.stats}>
        <Stat label="Approved & invested" value={money(sum(approved))} icon="trending" tone="success" note={`${approved.length} investments`} />
        <Stat label="Awaiting review" value={money(sum(pending))} icon="clock" tone="warning" note={`${pending.length} requests`} />
        <Stat label="Investing clients" value={String(investors.size)} icon="users" />
        <Stat label="Products picked" value={String(picks.length)} icon="briefcase" tone="info" />
      </div>

      <div className={mine.filters}>
        {kinds.map((k) => (
          <button
            key={k.id}
            type="button"
            className={kind === k.id ? mine.filterOn : undefined}
            onClick={() => setKind(k.id)}
          >
            {k.label}
          </button>
        ))}
      </div>

      <Card title="What clients pick" icon="target">
        <div className={styles.cardBody}>
          {picks.length ? (
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Investment</th>
                    <th>Clients</th>
                    <th>Investments</th>
                    <th>Approved</th>
                    <th>Pending</th>
                    <th className={mine.shareCol}>Share</th>
                  </tr>
                </thead>
                <tbody>
                  {picks.map((p) => (
                    <tr key={`${p.kind}:${p.name}`}>
                      <td>
                        <strong>{p.name}</strong>
                        <span className={styles.muted}>{kindLabel(p.kind)}</span>
                      </td>
                      <td>{p.clients.size}</td>
                      <td>{p.count}</td>
                      <td>{money(p.approved)}</td>
                      <td>{money(p.pending)}</td>
                      <td className={mine.shareCol}>
                        <span className={mine.bar}>
                          <span style={{ width: `${topTotal ? ((p.approved + p.pending) / topTotal) * 100 : 0}%` }} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty icon="inbox" title="No investments yet" text="Plans, assets and listings clients invest in will be summarised here." />
          )}
        </div>
      </Card>

      <Card
        title="All investments"
        icon="history"
        action={
          <div className={mine.cardTools}>
            <label className={styles.search}>
              <input
                type="search"
                placeholder="Search client or investment…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <select
              className={mine.select}
              value={status}
              onChange={(event) => setStatus(event.target.value as StatusFilter)}
              aria-label="Status"
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        }
      >
        <div className={styles.cardBody}>
          <Feedback error={error} notice={notice} />
          {rows.length ? (
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Client</th>
                    <th>Picked</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((t) => (
                    <tr key={t.id}>
                      <td>{t.date}</td>
                      <td>{t.name ?? "Account unavailable"}</td>
                      <td>
                        <strong>{t.pick.name}</strong>
                        <span className={styles.muted}>{kindLabel(t.pick.kind)}</span>
                      </td>
                      <td>{money(t.amount)}</td>
                      <td>
                        {t.status === "pending" ? (
                          <div className={own.rowActions}>
                            <button type="button" onClick={() => onReview(t.id, "approved")}>
                              Approve
                            </button>
                            <button type="button" className={own.danger} onClick={() => onReview(t.id, "rejected")}>
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className={`${styles.pill} ${styles[t.status]}`}>{t.status}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty icon="inbox" title="No matching investments" text="Change the filters to see other investments." />
          )}
        </div>
      </Card>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Client accounts                                                      */
/* ------------------------------------------------------------------ */

function ClientAccounts({ onChanged }: { onChanged: () => void }) {
  const [users, setUsers] = useState<ManagedUser[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const response = await fetch("/api/admin/users", { cache: "no-store" });
      const data = response.ok ? await response.json() : { users: [] };
      if (active) setUsers(data.users);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (users ?? []).filter((u) => {
      if (filter === "active" && u.suspended) return false;
      if (filter === "suspended" && !u.suspended) return false;
      if (!term) return true;
      return [u.name, u.username, u.email, u.country, u.phone ?? ""].some((v) =>
        v.toLowerCase().includes(term),
      );
    });
  }, [users, query, filter]);

  const selected = users?.find((u) => u.id === selectedId) ?? null;
  const totalBalance = (users ?? []).reduce((sum, u) => sum + u.balance, 0);
  const suspendedCount = (users ?? []).filter((u) => u.suspended).length;
  const pendingCount = (users ?? []).reduce((sum, u) => sum + u.pending, 0);

  async function act(body: Record<string, unknown>, success: string) {
    if (!selected) return false;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/users/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Something went wrong.");
      setUsers(data.users);
      setNotice(success);
      onChanged();
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Something went wrong.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function select(id: string) {
    setSelectedId(id === selectedId ? null : id);
    setError("");
    setNotice("");
  }

  return (
    <div className={styles.stack}>
      <div className={styles.stats}>
        <Stat label="Registered accounts" value={String(users?.length ?? 0)} icon="users" />
        <Stat label="Total client balances" value={money(totalBalance)} icon="wallet" tone="success" />
        <Stat label="Pending requests" value={String(pendingCount)} icon="clock" tone="warning" />
        <Stat label="Suspended accounts" value={String(suspendedCount)} icon="lock" tone="info" />
      </div>

      <div className={own.adminGrid}>
        <Card title="Accounts" icon="users">
          <div className={`${styles.cardBody} ${mine.toolbar}`}>
            <label className={styles.search}>
              <input
                type="search"
                placeholder="Search name, username, email, country…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <div className={mine.filters}>
              {(["all", "active", "suspended"] as Filter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  className={filter === f ? mine.filterOn : undefined}
                  onClick={() => setFilter(f)}
                >
                  {f[0].toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className={styles.cardBody}>
            {users !== null && visible.length === 0 ? (
              <Empty
                icon="inbox"
                title={users.length ? "No matching accounts" : "No accounts yet"}
                text={
                  users.length
                    ? "Try a different search or filter."
                    : "Client accounts appear here once people register."
                }
              />
            ) : (
              visible.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  className={`${own.adminRow} ${mine.userRow} ${
                    u.id === selectedId ? mine.userRowOn : ""
                  } ${u.suspended ? own.hidden : ""}`}
                  onClick={() => select(u.id)}
                >
                  <span className={`${own.avatar} ${mine.avatar}`}>{initials(u.name)}</span>
                  <div>
                    <strong>
                      {u.name}
                      {u.suspended && <em className={mine.badge}>Suspended</em>}
                    </strong>
                    <span>
                      @{u.username} · {u.email}
                    </span>
                  </div>
                  <div className={mine.rowBalance}>
                    <strong>{money(u.balance)}</strong>
                    <span>
                      {u.pending ? `${u.pending} pending` : `${u.transactionCount} records`}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>

        {selected ? (
          <Card title={selected.name} icon="user">
            <div className={`${styles.cardBody} ${mine.detail}`}>
              <Feedback error={error} notice={notice} />

              <dl className={mine.facts}>
                <div><dt>Username</dt><dd>@{selected.username}</dd></div>
                <div><dt>Email</dt><dd><a href={`mailto:${selected.email}`}>{selected.email}</a></dd></div>
                <div><dt>Phone</dt><dd>{selected.phone || "—"}</dd></div>
                <div><dt>Country</dt><dd>{selected.country || "—"}</dd></div>
                <div>
                  <dt>Registered</dt>
                  <dd>{selected.createdAt ? new Date(selected.createdAt).toLocaleDateString() : "Not recorded"}</dd>
                </div>
                <div><dt>Referred by</dt><dd>{selected.referralId || "—"}</dd></div>
                <div><dt>Referrals</dt><dd>{selected.referrals}</dd></div>
                <div><dt>Linked wallets</dt><dd>{selected.wallets}</dd></div>
                <div><dt>Balance</dt><dd><strong>{money(selected.balance)}</strong></dd></div>
                <div><dt>Status</dt><dd>{selected.suspended ? "Suspended" : "Active"}</dd></div>
              </dl>

              <form
                key={selected.id}
                className={mine.adjust}
                onSubmit={(event) => {
                  event.preventDefault();
                  const form = event.currentTarget;
                  const body = Object.fromEntries(new FormData(form).entries());
                  void act(
                    { action: "adjust", ...body },
                    body.direction === "credit" ? "Balance credited." : "Balance debited.",
                  ).then((ok) => ok && form.reset());
                }}
              >
                <h3>Adjust balance</h3>
                <div className={own.pair}>
                  <Field label="Type">
                    <select name="direction" defaultValue="credit">
                      <option value="credit">Credit (add)</option>
                      <option value="debit">Debit (remove)</option>
                    </select>
                  </Field>
                  <Field label="Amount ($)">
                    <input name="amount" type="number" min="0.01" step="0.01" required />
                  </Field>
                </div>
                <Field label="Reason (shown to the client)">
                  <input name="note" maxLength={200} placeholder="e.g. Correction for deposit #1024" required />
                </Field>
                <button className={styles.accentButton} disabled={busy}>
                  Apply adjustment
                </button>
              </form>

              <div className={mine.access}>
                <div>
                  <h3>Account access</h3>
                  <p className={styles.muted}>
                    {selected.suspended
                      ? "This client can't sign in or use their account."
                      : "Suspending blocks sign-in and every account action until reactivated."}
                  </p>
                </div>
                <button
                  type="button"
                  className={selected.suspended ? styles.greenButton : mine.danger}
                  disabled={busy}
                  onClick={() => {
                    if (
                      !selected.suspended &&
                      !window.confirm(`Suspend ${selected.name}'s account?`)
                    ) {
                      return;
                    }
                    void act(
                      { action: selected.suspended ? "reactivate" : "suspend" },
                      selected.suspended ? "Account reactivated." : "Account suspended.",
                    );
                  }}
                >
                  {selected.suspended ? "Reactivate account" : "Suspend account"}
                </button>
              </div>

              <div>
                <h3>Recent transactions</h3>
                {selected.transactions.length ? (
                  <div className={styles.tableScroll}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Type</th>
                          <th>Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selected.transactions.map((t) => (
                          <tr key={t.id}>
                            <td>{t.date}</td>
                            <td>
                              {typeLabel[t.type]}
                              {t.method && <span className={styles.muted}>{t.method}</span>}
                            </td>
                            <td>{money(t.amount)}</td>
                            <td>
                              <span className={`${styles.pill} ${styles[t.status]}`}>{t.status}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className={styles.muted}>No transactions yet.</p>
                )}
              </div>
            </div>
          </Card>
        ) : (
          <Card>
            <Empty
              icon="user"
              title="Select an account"
              text="Choose a client on the left to see their details, adjust their balance or manage access."
            />
          </Card>
        )}
      </div>
    </div>
  );
}
