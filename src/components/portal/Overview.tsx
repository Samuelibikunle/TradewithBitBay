"use client";

import { useState } from "react";
import { Icon, type IconName } from "../Icon";
import { Feedback } from "../Portal";
import { useQuotes, formatPrice } from "../site/useQuotes";
import {
  coins,
  cryptoAssets,
  isCredit,
  money,
  stocks,
  termDays,
  typeLabel,
  type Transaction,
} from "@/lib/client";
import { Empty, StatusPill, type ViewProps } from "./Views";
import styles from "./overview.module.css";

/* ------------------------------------------------------------------ */
/* Figures, all derived from the client's own records                  */
/* ------------------------------------------------------------------ */

type Position = {
  investment: Transaction;
  kind: string;
  name: string;
  value: number;
  pnl: number;
};

const isLive = (t: Transaction) =>
  t.type === "investment" && t.status === "approved" && !t.settledAt;

/** Investments (not rejected, not completed) with their value and realised P/L. */
function positions(transactions: Transaction[]): Position[] {
  const pnl = new Map<string, number>();
  for (const t of transactions) {
    if (t.status !== "approved" || !t.ref) continue;
    if (t.type === "profit") pnl.set(t.ref, (pnl.get(t.ref) ?? 0) + t.amount);
    if (t.type === "loss") pnl.set(t.ref, (pnl.get(t.ref) ?? 0) - t.amount);
  }
  return transactions
    .filter((t) => t.type === "investment" && t.status !== "rejected" && !t.settledAt)
    .map((t) => {
      const [, kind = "Plan", name = t.detail ?? "Investment"] =
        /^(\w+): (.+)$/.exec(t.detail ?? "") ?? [];
      return { investment: t, kind, name, value: t.value ?? t.amount, pnl: pnl.get(t.id) ?? 0 };
    });
}

function summary(list: Position[]) {
  const live = list.filter((p) => isLive(p.investment));
  return {
    value: live.reduce((total, p) => total + p.value, 0),
    invested: live.reduce((total, p) => total + p.investment.amount, 0),
    pnl: list.reduce((total, p) => total + p.pnl, 0),
    count: live.length,
  };
}

const signed = (amount: number) => `${amount >= 0 ? "+" : "−"}${money(Math.abs(amount))}`;
const coinColor = (symbol: string) =>
  coins.find((c) => c.symbol === symbol)?.color ??
  ({ BNB: "#f3ba2f", ADA: "#3468d1" } as Record<string, string>)[symbol] ??
  "var(--accent)";

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */

export function Overview(props: ViewProps) {
  const { user, transactions, go } = props;
  const all = positions(transactions);
  const stock = all.filter((p) => p.kind === "Stock");
  const crypto = all.filter((p) => p.kind === "Crypto");
  const managed = all.filter((p) => p.kind !== "Stock" && p.kind !== "Crypto");
  const totals = summary(all);
  const [now] = useState(() => Date.now());

  const pending = transactions.filter((t) => t.status === "pending");
  const reserved = pending
    .filter((t) => t.type === "withdrawal" || t.type === "investment")
    .reduce((total, t) => total + t.amount, 0);
  const available = Math.max(0, user.balance - reserved);
  const returns = transactions
    .filter((t) => t.status === "approved" && (t.type === "profit" || t.type === "loss"))
    .reduce((total, t) => total + (t.type === "profit" ? t.amount : -t.amount), 0);

  return (
    <div className={styles.page}>
      <Feedback error={props.error} notice={props.notice} />

      <section className={styles.hero}>
        <div className={styles.heroMain}>
          <span className={styles.eyebrow}>Total account value</span>
          <strong className={styles.heroValue}>{money(user.balance + totals.value)}</strong>
          <span className={styles.heroNote}>
            Balance {money(user.balance)} · Invested {money(totals.value)}
          </span>
          <div className={styles.actions}>
            <button className={styles.primary} onClick={() => go("fund")}>
              <Icon name="download" size={18} /> Fund account
            </button>
            <button className={styles.ghost} onClick={() => go("withdraw")}>
              <Icon name="upload" size={18} /> Withdraw
            </button>
            <button className={styles.ghost} onClick={() => go("transfer")}>
              <Icon name="send" size={18} /> Transfer
            </button>
          </div>
        </div>
        <div className={styles.heroStats}>
          <Figure icon="wallet" label="Available balance" value={money(available)} />
          <Figure icon="briefcase" label="Active investments" value={String(totals.count)} />
          <Figure
            icon="trending"
            label="Net returns"
            value={signed(returns)}
            tone={returns > 0 ? "up" : returns < 0 ? "down" : undefined}
          />
          <Figure
            icon="clock"
            label="Pending requests"
            value={String(pending.length)}
            onClick={pending.length ? () => go("history") : undefined}
          />
        </div>
      </section>

      <Markets />

      <div className={styles.split}>
        <Portfolio
          title="Stock Portfolio"
          icon="chartLine"
          unit="Stocks"
          list={stock}
          emptyTitle="Portfolio empty"
          emptyText="Invest in global stocks to build your portfolio and track your positions here."
          cta="Invest in stocks"
          onCta={() => go("stockInvest")}
        />
        <Portfolio
          title="Crypto Portfolio"
          icon="bitcoin"
          unit="Coins"
          list={crypto}
          emptyTitle="No crypto positions"
          emptyText="Your crypto positions will appear here once you invest."
          cta="Invest in crypto"
          onCta={() => go("crypto")}
        />
      </div>

      <section className={styles.card}>
        <header className={styles.cardHead}>
          <h2>Active Investments</h2>
          {managed.length > 0 && (
            <button className={styles.link} onClick={() => go("active")}>
              View all <Icon name="arrowRight" size={16} />
            </button>
          )}
        </header>
        {managed.length ? (
          <div className={styles.plans}>
            {managed.map((p) => (
              <PlanRow key={p.investment.id} position={p} now={now} />
            ))}
          </div>
        ) : (
          <Empty
            icon="grid"
            title="No active plans"
            text="Choose an investment plan to put your balance to work. Results depend on market performance and are not guaranteed."
            action={
              <button className={styles.primary} onClick={() => go("options")}>
                <Icon name="briefcase" size={18} /> Browse plans
              </button>
            }
          />
        )}
      </section>

      <section className={styles.card}>
        <header className={styles.cardHead}>
          <h2>Recent Transactions</h2>
          <button className={styles.link} onClick={() => go("history")}>
            View history <Icon name="arrowRight" size={16} />
          </button>
        </header>
        <Recent rows={transactions.slice(0, 6)} />
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function Figure({
  icon,
  label,
  value,
  tone,
  onClick,
}: {
  icon: IconName;
  label: string;
  value: string;
  tone?: "up" | "down";
  onClick?: () => void;
}) {
  const body = (
    <>
      <span className={styles.figureIcon}>
        <Icon name={icon} size={18} />
      </span>
      <span className={styles.figureLabel}>{label}</span>
      <strong className={tone ? styles[tone] : ""}>{value}</strong>
    </>
  );
  return onClick ? (
    <button className={styles.figure} onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className={styles.figure}>{body}</div>
  );
}

function Markets() {
  const quotes = useQuotes();
  return (
    <section className={styles.card}>
      <header className={styles.cardHead}>
        <h2>Market Overview</h2>
        <span className={styles.live}>Live · CoinGecko</span>
      </header>
      <div className={styles.tickers}>
        {coins.map((coin) => {
          const quote = quotes?.find((q) => q.symbol === coin.symbol);
          return (
            <div key={coin.symbol} className={styles.ticker}>
              <div className={styles.tickerHead}>
                <span className={styles.badge} style={{ background: coin.color }}>
                  {coin.symbol.slice(0, 1)}
                </span>
                <div>
                  <strong>{coin.name}</strong>
                  <span>{coin.symbol}</span>
                </div>
              </div>
              {quote ? (
                <>
                  <b className={styles.price}>{formatPrice(quote.price)}</b>
                  <span className={quote.change >= 0 ? styles.up : styles.down}>
                    {quote.change >= 0 ? "▲" : "▼"} {Math.abs(quote.change).toFixed(2)}%
                  </span>
                </>
              ) : (
                <>
                  <b className={styles.price}>{quotes ? "—" : "…"}</b>
                  <span className={styles.muted}>
                    {quotes ? "Price unavailable" : "Loading"}
                  </span>
                </>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Portfolio({
  title,
  icon,
  unit,
  list,
  emptyTitle,
  emptyText,
  cta,
  onCta,
}: {
  title: string;
  icon: IconName;
  unit: string;
  list: Position[];
  emptyTitle: string;
  emptyText: string;
  cta: string;
  onCta: () => void;
}) {
  const totals = summary(list);
  return (
    <section className={styles.card}>
      <header className={styles.cardHead}>
        <h2>{title}</h2>
        <button className={styles.link} onClick={onCta}>
          {cta} <Icon name="arrowRight" size={16} />
        </button>
      </header>
      <div className={styles.miniStats}>
        <div>
          <span>Portfolio value</span>
          <strong>{money(totals.value)}</strong>
        </div>
        <div>
          <span>Total invested</span>
          <strong>{money(totals.invested)}</strong>
        </div>
        <div>
          <span>Realised P/L</span>
          <strong className={totals.pnl > 0 ? styles.up : totals.pnl < 0 ? styles.down : ""}>
            {signed(totals.pnl)}
          </strong>
        </div>
        <div>
          <span>Assets</span>
          <strong>
            {totals.count} {unit}
          </strong>
        </div>
      </div>
      {list.length ? (
        <div className={styles.positions}>
          {list.map((p) => (
            <div key={p.investment.id} className={styles.position}>
              <span
                className={styles.badge}
                style={{ background: p.kind === "Crypto" ? coinColor(p.name) : "var(--accent)" }}
              >
                {p.kind === "Crypto" ? p.name.slice(0, 1) : <Icon name={icon} size={16} />}
              </span>
              <div className={styles.positionName}>
                <strong>{p.name}</strong>
                <span>{assetName(p)}</span>
              </div>
              <div className={styles.positionValue}>
                <strong>{money(p.value)}</strong>
                {p.pnl !== 0 && (
                  <span className={p.pnl > 0 ? styles.up : styles.down}>{signed(p.pnl)}</span>
                )}
              </div>
              <StatusPill status={p.investment.status} />
            </div>
          ))}
        </div>
      ) : (
        <Empty
          icon={icon}
          title={emptyTitle}
          text={emptyText}
          action={
            <button className={styles.primary} onClick={onCta}>
              <Icon name="arrowRight" size={18} /> {cta}
            </button>
          }
        />
      )}
    </section>
  );
}

function assetName(p: Position) {
  if (p.kind === "Stock") return stocks.find((s) => s.symbol === p.name)?.name ?? "Stock";
  if (p.kind === "Crypto") return cryptoAssets.find((c) => c.symbol === p.name)?.name ?? "Crypto";
  return p.kind;
}

function PlanRow({ position: p, now }: { position: Position; now: number }) {
  const t = p.investment;
  const days = termDays(t.detail);
  let progress: number | null = null;
  if (days && t.reviewedAt && t.status === "approved") {
    const elapsed = (now - new Date(t.reviewedAt).getTime()) / 86_400_000;
    progress = Math.min(100, Math.max(0, (elapsed / days) * 100));
  }
  return (
    <div className={styles.plan}>
      <div className={styles.planTop}>
        <span className={styles.figureIcon}>
          <Icon name={p.kind === "Bot" ? "bot" : p.kind === "Copy" ? "users" : "briefcase"} size={18} />
        </span>
        <div className={styles.positionName}>
          <strong>{p.name}</strong>
          <span>
            {p.kind} · started {t.date}
            {days ? ` · ${days}-day term` : ""}
          </span>
        </div>
        <div className={styles.positionValue}>
          <strong>{money(p.value)}</strong>
          {p.pnl !== 0 && (
            <span className={p.pnl > 0 ? styles.up : styles.down}>{signed(p.pnl)}</span>
          )}
        </div>
        <StatusPill status={t.status} />
      </div>
      {progress !== null && (
        <div className={styles.progress} title={`${Math.round(progress)}% of term`}>
          <span style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  );
}

function Recent({ rows }: { rows: Transaction[] }) {
  if (!rows.length) {
    return (
      <Empty
        icon="inbox"
        title="No transactions yet"
        text="Deposits, withdrawals and investments will be listed here."
      />
    );
  }
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>ID</th>
            <th>Type</th>
            <th>Amount</th>
            <th>Status</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id}>
              <td className={styles.mono}>TX-{t.id.replace(/-/g, "").slice(0, 6).toUpperCase()}</td>
              <td>
                <strong>{typeLabel[t.type]}</strong>
                {(t.detail || t.method) && (
                  <span className={styles.muted}>
                    {(t.type === "investment" ? t.detail : t.method)?.replace(/^\w+: /, "")}
                  </span>
                )}
              </td>
              <td className={isCredit(t.type) ? styles.up : styles.down}>
                {isCredit(t.type) ? "+" : "−"}
                {money(t.amount)}
              </td>
              <td>
                <StatusPill status={t.status} />
              </td>
              <td className={styles.dateCell}>{t.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
