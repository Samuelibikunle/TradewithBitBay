"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Icon, type IconName } from "../Icon";
import { Feedback, Field, type PortalProps } from "../Portal";
import {
  cryptoAssets,
  isCredit,
  money,
  BANK_METHOD,
  paymentMethods,
  type BankDetails,
  plans,
  stocks,
  termDays,
  typeLabel,
  type Transaction,
} from "@/lib/client";
import { TradingView } from "./TradingView";
import styles from "./views.module.css";

export type ViewProps = PortalProps & { go: (id: string) => void; openChat: () => void };
type Method = (typeof paymentMethods)[number] & {
  address?: string | null;
  bank?: BankDetails | null;
};

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

export function PageHead({
  icon,
  title,
  sub,
  actions,
}: {
  icon?: IconName;
  title: string;
  sub: string;
  actions?: ReactNode;
}) {
  return (
    <div className={styles.pageHead}>
      <div className={styles.pageTitle}>
        {icon && (
          <span className={styles.pageIcon}>
            <Icon name={icon} size={22} />
          </span>
        )}
        <div>
          <h1>{title}</h1>
          <p>{sub}</p>
        </div>
      </div>
      {actions && <div className={styles.pageActions}>{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  icon,
  children,
  className = "",
  action,
}: {
  title?: string;
  icon?: IconName;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <section className={`${styles.card} ${className}`}>
      {title && (
        <header className={styles.cardHead}>
          <h2>
            {icon && <Icon name={icon} size={20} />} {title}
          </h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Stat({
  label,
  value,
  icon,
  tone = "accent",
  note,
}: {
  label: string;
  value: string;
  icon: IconName;
  tone?: "accent" | "success" | "warning" | "info";
  note?: string;
}) {
  return (
    <div className={styles.stat}>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        {note && <small>{note}</small>}
      </div>
      <span className={`${styles.statIcon} ${styles[tone]}`}>
        <Icon name={icon} size={20} />
      </span>
    </div>
  );
}

function CoinBadge({ symbol, color }: { symbol: string; color: string }) {
  return (
    <span className={styles.coin} style={{ background: color }}>
      {symbol === BANK_METHOD ? <Icon name="bank" size={16} /> : symbol.slice(0, 1)}
    </span>
  );
}

export function Empty({
  icon,
  title,
  text,
  action,
}: {
  icon: IconName;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className={styles.empty}>
      <span className={styles.emptyIcon}>
        <Icon name={icon} size={28} />
      </span>
      <strong>{title}</strong>
      <p>{text}</p>
      {action}
    </div>
  );
}

export function StatusPill({ status }: { status: Transaction["status"] }) {
  return <span className={`${styles.pill} ${styles[status]}`}>{status}</span>;
}

function submitWith(
  handler: (form: FormData) => Promise<boolean>,
  after?: () => void,
) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    void handler(new FormData(form)).then((ok) => {
      if (ok) {
        form.reset();
        after?.();
      }
    });
  };
}

const sum = (list: Transaction[]) => list.reduce((total, t) => total + t.amount, 0);
const investments = (transactions: Transaction[], prefix = "") =>
  transactions.filter(
    (t) => t.type === "investment" && (t.detail ?? "").startsWith(prefix),
  );

/** Balance minus withdrawals/investments still waiting for review. */
function available(props: PortalProps) {
  const reserved = sum(
    props.transactions.filter(
      (t) =>
        t.status === "pending" &&
        (t.type === "withdrawal" || t.type === "investment"),
    ),
  );
  return Math.max(0, props.user.balance - reserved);
}

function useMethods() {
  const [methods, setMethods] = useState<Method[]>(paymentMethods);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/payment-methods", { cache: "no-store" });
        if (response.ok && active) setMethods((await response.json()).methods);
      } catch {
        /* keep defaults without addresses */
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);
  return methods;
}

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={styles.copyButton}
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
    >
      <Icon name="copy" size={16} /> {copied ? "Copied" : label}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Deposits                                                            */
/* ------------------------------------------------------------------ */

export function DepositView(props: ViewProps) {
  const methods = useMethods();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string>("");
  const method = methods.find((m) => m.symbol === selected);
  const shown = methods.filter((m) =>
    `${m.symbol} ${m.name} ${m.network}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className={styles.stack}>
      <PageHead
        icon="wallet"
        title="Deposits"
        sub="Fund your account"
        actions={
          <>
            <button className={styles.darkButton} onClick={() => props.go("history")}>
              Deposit history
            </button>
            <button
              className={styles.accentButton}
              onClick={() => setSelected(methods[0]?.symbol ?? "")}
            >
              New deposit
            </button>
          </>
        }
      />

      <Card title="Select deposit method" className={styles.barTitle}>
        <div className={styles.toolbar}>
          <span className={styles.tabActive}>All methods</span>
          <label className={styles.search}>
            <Icon name="eye" size={18} />
            <input
              placeholder="Search payment methods…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        <div className={styles.methodTable}>
          <div className={styles.methodHeadRow}>
            <span>Asset / network</span>
            <span>Limits</span>
            <span>Operation</span>
          </div>
          {shown.map((m) => (
            <div
              key={m.symbol}
              className={`${styles.methodRow} ${selected === m.symbol ? styles.methodSelected : ""}`}
            >
              <div className={styles.methodName}>
                <CoinBadge symbol={m.symbol} color={m.color} />
                <div>
                  <strong>{m.name}</strong>
                  <span>{m.symbol === BANK_METHOD ? "Local or international transfer" : `${m.network} network`}</span>
                </div>
              </div>
              <span className={styles.threshold}>
                <small>Min</small> {money(m.min)}
              </span>
              <button
                className={styles.whiteButton}
                onClick={() => setSelected(m.symbol)}
              >
                Deposit <Icon name="arrowRight" size={16} />
              </button>
            </div>
          ))}
          {!shown.length && (
            <Empty icon="inbox" title="No methods found" text="Try another search." />
          )}
        </div>
      </Card>

      <Card
        title="Deposit details"
        icon="briefcase"
        className={styles.topAccent}
      >
        <div className={styles.depositBody}>
          <Feedback error={props.error} notice={props.notice} />
          {method ? (
            <form
              className={styles.depositForm}
              onSubmit={submitWith((form) => props.onRequest("deposit", form))}
            >
              <input type="hidden" name="method" value={method.symbol} />
              <div className={styles.selectedMethod}>
                <CoinBadge symbol={method.symbol} color={method.color} />
                <div>
                  <strong>{method.name}</strong>
                  <span>
                    {method.symbol === BANK_METHOD ? method.network : `${method.network} network`}{" "}
                    · minimum {money(method.min)}
                  </span>
                </div>
                <button
                  type="button"
                  className={styles.linkButton}
                  onClick={() => setSelected("")}
                >
                  Change
                </button>
              </div>
              {method.bank ? (
                <div className={styles.addressBox}>
                  <span>
                    Transfer the money to this bank account, then submit the
                    amount you sent:
                  </span>
                  <dl className={styles.bankDetails}>
                    {[
                      ["Bank", method.bank.bankName],
                      ["Account name", method.bank.accountName],
                      ["Account number / IBAN", method.bank.accountNumber],
                      ["SWIFT / routing", method.bank.routing],
                      ["Payment reference", props.user.username],
                    ]
                      .filter((row): row is [string, string] => Boolean(row[1]))
                      .map(([label, value]) => (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>
                            <code>{value}</code>
                            <CopyButton value={value} />
                          </dd>
                        </div>
                      ))}
                  </dl>
                  <small className={styles.addressWarning}>
                    <Icon name="alert" size={14} /> Put your payment reference in
                    the transfer note so we can match it to your account. Only pay
                    into the account shown on this page — we will never send you
                    different bank details by chat, email or phone. If anyone
                    does, don&apos;t pay and contact support.
                  </small>
                </div>
              ) : method.address ? (
                <div className={styles.addressBox}>
                  <span>
                    Send {method.symbol} ({method.network}) to this address, then
                    submit the amount you sent:
                  </span>
                  <code>{method.address}</code>
                  <CopyButton value={method.address} label="Copy address" />
                  <small className={styles.addressWarning}>
                    <Icon name="alert" size={14} /> Only send to the address shown
                    on this page, on the {method.network} network. We will never
                    send you a different address by chat, email or phone — if
                    anyone does, don&apos;t pay it and contact support.
                  </small>
                </div>
              ) : (
                <div className={styles.warnBox}>
                  <Icon name="alert" size={18} /> {method.name} deposits aren&apos;t
                  available yet. Please choose another method.
                </div>
              )}
              {method.bank && (
                <Field label="Name on the account you paid from *">
                  <input
                    name="detail"
                    placeholder="So we can match your transfer"
                    defaultValue={props.user.name}
                    maxLength={80}
                    required
                  />
                </Field>
              )}
              <label className={styles.amountField}>
                <span>
                  Amount to deposit <em>USD</em>
                </span>
                <div>
                  <b>$</b>
                  <input
                    name="amount"
                    type="number"
                    min={method.min}
                    step="0.01"
                    placeholder="0.00"
                    required
                  />
                </div>
              </label>
              <button
                className={styles.bigButton}
                disabled={props.busy || !(method.address || method.bank)}
              >
                {props.busy ? "Submitting…" : "I've sent the payment"}{" "}
                <Icon name="arrowRight" size={18} />
              </button>
              <p className={styles.secureNote}>
                <Icon name="shieldCheck" size={16} /> Credited after our team
                confirms the payment
              </p>
            </form>
          ) : (
            <Empty
              icon="download"
              title="Choose a method"
              text="Select a deposit method above to continue."
            />
          )}
        </div>
      </Card>

      <div className={styles.grid3}>
        <Card title="Deposit process" icon="check">
          <ol className={styles.steps}>
            {[
              ["Select method", "Choose your preferred deposit method from the list."],
              ["Enter amount", "Specify the amount you are depositing."],
              ["Complete payment", "Send the payment to the wallet address or bank account provided."],
              ["Confirmation", "Your balance updates once our team confirms receipt."],
            ].map(([title, text], index) => (
              <li key={title}>
                <span>{index + 1}</span>
                <div>
                  <strong>{title}</strong>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
        <Card title="Security tips" icon="alert">
          <ul className={styles.ticks}>
            <li>Always verify payment details before confirming transactions.</li>
            <li>Use a secure, private internet connection when making deposits.</li>
            <li>For crypto deposits, double-check the network to avoid losing funds.</li>
            <li>Never share your password or wallet recovery phrase with anyone — we will never ask for it.</li>
          </ul>
          <div className={styles.warnBox}>
            <Icon name="alert" size={18} /> Need help with your deposit? Use the
            chat button to contact support.
          </div>
        </Card>
        <Card title="Deposit policy" icon="folder">
          <dl className={styles.policy}>
            <div>
              <dt>Processing time<span>All payment methods</span></dt>
              <dd>After confirmation</dd>
            </div>
            <div>
              <dt>Minimum deposit<span>Platform requirement</span></dt>
              <dd>{money(Math.min(...paymentMethods.map((m) => m.min)))}</dd>
            </div>
            <div>
              <dt>Deposit methods<span>Available options</span></dt>
              <dd>{paymentMethods.length}</dd>
            </div>
          </dl>
          <button className={styles.linkButton} onClick={() => props.go("history")}>
            View deposit history <Icon name="chevron" size={14} />
          </button>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Withdrawals                                                         */
/* ------------------------------------------------------------------ */

export function WithdrawView(props: ViewProps) {
  const free = available(props);
  const [method, setMethod] = useState(paymentMethods[0].symbol);
  const bank = method === BANK_METHOD;
  return (
    <div className={styles.stack}>
      <PageHead
        icon="upload"
        title="Withdraw funds"
        sub="Send funds from your balance to your own wallet or bank account"
        actions={
          <button className={styles.darkButton} onClick={() => props.go("history")}>
            Withdrawal history
          </button>
        }
      />
      <Card className={styles.narrow}>
        <div className={styles.balanceLine}>
          <Icon name="wallet" size={28} />
          <div>
            <strong>{money(free)}</strong>
            <span>Available to withdraw</span>
          </div>
        </div>
        <Feedback error={props.error} notice={props.notice} />
        <form
          className={styles.form}
          onSubmit={submitWith(
            (form) => props.onRequest("withdrawal", form),
            () => setMethod(paymentMethods[0].symbol),
          )}
        >
          <Field label="Withdrawal method *">
            <select
              name="method"
              required
              value={method}
              onChange={(event) => setMethod(event.target.value)}
            >
              {paymentMethods.map((m) => (
                <option key={m.symbol} value={m.symbol}>
                  {m.name} — {m.network}
                </option>
              ))}
            </select>
          </Field>
          {bank ? (
            <>
              <Field label="Bank name *">
                <input name="bankName" placeholder="e.g. Chase, Barclays, GTBank" maxLength={80} required />
              </Field>
              <Field label="Account holder name *">
                <input
                  name="accountName"
                  placeholder="Name exactly as it appears on the account"
                  defaultValue={props.user.name}
                  maxLength={80}
                  autoComplete="name"
                  required
                />
              </Field>
              <Field label="Account number / IBAN *">
                <input
                  name="accountNumber"
                  placeholder="Enter your account number or IBAN"
                  pattern="[A-Za-z0-9\s\-]{4,40}"
                  autoComplete="off"
                  required
                />
              </Field>
              <Field label="SWIFT / BIC, routing or sort code">
                <input
                  name="routing"
                  placeholder="Needed for international or US/UK transfers"
                  maxLength={40}
                  autoComplete="off"
                />
              </Field>
            </>
          ) : (
          <>
          <Field label="Your wallet address *">
            <input
              name="detail"
              list="linked-wallets"
              placeholder={
                props.user.wallets?.length
                  ? "Pick a linked wallet or paste an address"
                  : "Paste the address that should receive the funds"
              }
              autoComplete="off"
              required
            />
          </Field>
          <datalist id="linked-wallets">
            {props.user.wallets?.map((wallet) => (
              <option key={wallet.address} value={wallet.address}>
                {wallet.walletName}
              </option>
            ))}
          </datalist>
          {!props.user.wallets?.length && (
            <p className={styles.hint}>
              Tip:{" "}
              <button type="button" className={styles.linkButton} onClick={() => props.go("wallet")}>
                connect your wallet
              </button>{" "}
              to choose it here instead of pasting the address.
            </p>
          )}
          </>
          )}
          <Field label="Amount ($) *">
            <input
              name="amount"
              type="number"
              min="1"
              step="0.01"
              max={free || undefined}
              placeholder="Enter the amount to withdraw"
              required
            />
          </Field>
          <p className={styles.hint}>
            {bank
              ? "Withdrawals are reviewed by our team before they are sent. Bank transfers can take 1–5 business days to arrive, and the account name must match your profile."
              : "Withdrawals are reviewed by our team before they are sent. Check the address and network carefully — crypto sent to a wrong address can't be recovered."}
          </p>
          <button className={styles.blockButton} disabled={props.busy || free <= 0}>
            {props.busy ? "Submitting…" : "Request withdrawal"}
          </button>
        </form>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Transaction records                                                 */
/* ------------------------------------------------------------------ */

const historyTabs = [
  { id: "deposit", label: "Deposits", icon: "download" as IconName },
  { id: "withdrawal", label: "Withdrawals", icon: "upload" as IconName },
  { id: "other", label: "Others", icon: "swap" as IconName },
];

export function HistoryView(props: ViewProps) {
  const [tab, setTab] = useState("deposit");
  const rows = props.transactions.filter((t) =>
    tab === "other" ? t.type !== "deposit" && t.type !== "withdrawal" : t.type === tab,
  );
  const label = historyTabs.find((t) => t.id === tab)!.label.toLowerCase();
  return (
    <div className={styles.stack}>
      <PageHead title="Transaction records" sub="View all your financial activity" />
      <Card>
        <div className={styles.tabs} role="tablist">
          {historyTabs.map((t) => (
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
        <TransactionTable
          rows={rows}
          empty={
            <Empty
              icon="inbox"
              title={`No ${label} found`}
              text={`Your ${label} history will appear here`}
            />
          }
        />
      </Card>
    </div>
  );
}

export function TransactionTable({
  rows,
  empty,
}: {
  rows: Transaction[];
  empty: ReactNode;
}) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Amount</th>
            <th>Type / mode</th>
            <th>Status</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id}>
              <td className={isCredit(t.type) ? styles.credit : styles.debit}>
                {isCredit(t.type) ? "+" : "−"}
                {money(t.amount)}
              </td>
              <td>
                <strong>{typeLabel[t.type]}</strong>
                <span className={styles.muted}>
                  {[t.method, t.type === "withdrawal" ? payoutLabel(t) : t.detail]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </td>
              <td>
                <StatusPill status={t.status} />
              </td>
              <td>{t.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && empty}
    </div>
  );
}

const short = (value?: string) =>
  value && value.length > 16 ? `${value.slice(0, 8)}…${value.slice(-6)}` : value;

/** Bank payouts: "Bank ••••1234"; crypto payouts: a shortened wallet address. */
const payoutLabel = (t: Transaction) => {
  const account = /Acct (\w+)/.exec(t.detail ?? "")?.[1];
  return account ? `${t.detail?.split(" · ")[0]} ••••${account.slice(-4)}` : short(t.detail);
};

/* ------------------------------------------------------------------ */
/* Internal transfer                                                   */
/* ------------------------------------------------------------------ */

export function TransferView(props: ViewProps & { onTransfer: (form: FormData) => Promise<boolean> }) {
  const free = available(props);
  return (
    <div className={styles.stack}>
      <PageHead title="Fund transfer" sub="Send money to another Tradewithbitbay account" />
      <Card className={styles.narrow}>
        <div className={styles.balanceLine}>
          <Icon name="wallet" size={28} />
          <div>
            <strong>{money(free)}</strong>
            <span>Your account balance</span>
          </div>
        </div>
        <Feedback error={props.error} notice={props.notice} />
        <form className={styles.form} onSubmit={submitWith(props.onTransfer)}>
          <Field label="Recipient email or username *">
            <input name="recipient" autoComplete="off" required />
          </Field>
          <Field label="Amount ($) *">
            <input
              name="amount"
              type="number"
              min="1"
              step="0.01"
              max={free || undefined}
              placeholder="Enter amount you want to transfer to recipient"
              required
            />
          </Field>
          <Field label="Confirm your password *">
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </Field>
          <p className={styles.hint}>
            Transfer charges: <b className={styles.fee}>0%</b> · Transfers are
            instant and can&apos;t be reversed.
          </p>
          <button className={styles.blockButton} disabled={props.busy || free <= 0}>
            {props.busy ? "Sending…" : "Proceed"}
          </button>
        </form>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Investment hub (plans)                                              */
/* ------------------------------------------------------------------ */

const quickAmounts = [100, 250, 500, 1_000, 2_000, 5_000];

export function InvestmentHub(props: ViewProps) {
  const [planName, setPlanName] = useState(plans.find((p) => p.popular)?.name ?? plans[0].name);
  const [amount, setAmount] = useState("");
  const plan = plans.find((p) => p.name === planName)!;
  const free = available(props);
  const value = Number(amount) || 0;

  return (
    <div className={styles.stack}>
      <div className={styles.hero}>
        <div>
          <h1>Investment hub</h1>
          <p>Choose a plan and invest from your account balance</p>
        </div>
        <div className={styles.heroBalance}>
          <span>
            <Icon name="wallet" size={20} />
          </span>
          <div>
            <small>Your balance</small>
            <strong>{money(free)}</strong>
          </div>
        </div>
      </div>

      <div className={styles.hubGrid}>
        <Card
          title="Investment options"
          icon="chartLine"
          action={<span className={styles.liveTag}>Open for subscriptions</span>}
        >
          <div className={styles.cardBody}>
            <div className={styles.planTiles}>
              {plans.map((p) => (
                <button
                  key={p.name}
                  className={`${styles.planTile} ${p.name === planName ? styles.planTileOn : ""}`}
                  onClick={() => {
                    setPlanName(p.name);
                    setAmount("");
                  }}
                >
                  <span className={styles.planTileIcon}>
                    <Icon name="chartLine" size={26} />
                  </span>
                  <strong>{p.name}</strong>
                  <small>From {money(p.min)}</small>
                  <em>{p.days}-day term</em>
                </button>
              ))}
            </div>

            <div className={styles.planDetail}>
              <div>
                <h3>{plan.name}</h3>
                <p>{plan.tag}</p>
              </div>
              <div className={styles.chips}>
                <span>Min: {money(plan.min)}</span>
                <span>Max: {money(plan.max)}</span>
                <span>{plan.days} days</span>
              </div>
            </div>

            <form
              className={styles.investGrid}
              onSubmit={submitWith(
                (form) => props.onRequest("investment", form),
                () => setAmount(""),
              )}
            >
              <input type="hidden" name="detail" value={`Plan: ${plan.name}`} />
              <div>
                <h4>Quick amount selection</h4>
                <div className={styles.quick}>
                  {quickAmounts.map((q) => (
                    <button
                      type="button"
                      key={q}
                      className={value === q ? styles.quickOn : ""}
                      onClick={() => setAmount(String(q))}
                    >
                      {q >= 1000 ? `$${q / 1000}K` : `$${q}`}
                    </button>
                  ))}
                </div>
                <h4>Or enter a custom amount</h4>
                <label className={styles.amountInput}>
                  <b>$</b>
                  <input
                    name="amount"
                    type="number"
                    min={plan.min}
                    max={plan.max}
                    step="0.01"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="0"
                    required
                  />
                </label>
                <div className={styles.rangeLabels}>
                  <span>{money(plan.min)}</span>
                  <span>{money(plan.max)}</span>
                </div>
              </div>
              <div>
                <h4>Payment method</h4>
                <div className={styles.payMethod}>
                  <span>
                    <Icon name="wallet" size={20} />
                  </span>
                  <div>
                    <strong>Account balance</strong>
                    <small>{money(free)} available</small>
                  </div>
                  <Icon name="check" size={18} />
                </div>
                <div className={styles.summary}>
                  <h4>Investment summary</h4>
                  <dl>
                    <dt>Selected plan</dt>
                    <dd>{plan.name}</dd>
                    <dt>Investment amount</dt>
                    <dd>{money(value)}</dd>
                    <dt>Payment method</dt>
                    <dd>Account balance</dd>
                    <dt>Duration</dt>
                    <dd>{plan.days} days</dd>
                  </dl>
                  <Feedback error={props.error} notice={props.notice} />
                  <button className={styles.blockButton} disabled={props.busy}>
                    <Icon name="chartLine" size={18} />{" "}
                    {props.busy ? "Submitting…" : "Confirm & invest"}
                  </button>
                  {value > free && (
                    <p className={styles.hint}>
                      Your balance is too low for this amount.{" "}
                      <button
                        type="button"
                        className={styles.linkButton}
                        onClick={() => props.go("fund")}
                      >
                        Fund your account
                      </button>
                    </p>
                  )}
                </div>
              </div>
            </form>
          </div>
        </Card>

        <div className={styles.stack}>
          <Card title="Your investment journey" icon="target">
            <ol className={styles.steps}>
              {[
                ["Choose your plan", "Pick the plan whose term and limits suit your goals and risk tolerance."],
                ["Fund your investment", "Deposit funds, then invest from your account balance."],
                ["Track your plan", "Follow the status of each investment under Active Investments."],
              ].map(([title, text], index) => (
                <li key={title}>
                  <span>{index + 1}</span>
                  <div>
                    <strong>{title}</strong>
                    <p>{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
          <Card title="Common questions" icon="chatSquare">
            <div className={styles.faq}>
              <details>
                <summary>How are returns calculated?</summary>
                <p>
                  Results depend on how the underlying assets perform over the
                  plan term. Returns are not fixed or guaranteed, and you could
                  lose some or all of the amount invested.
                </p>
              </details>
              <details>
                <summary>How is my request handled?</summary>
                <p>
                  Every investment request is reviewed by our team before your
                  balance changes. You can follow its status in your transaction
                  records.
                </p>
              </details>
              <details>
                <summary>Can I withdraw before the term ends?</summary>
                <p>
                  Contact support through the chat button to discuss early
                  withdrawal for your plan.
                </p>
              </details>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Active investments                                                  */
/* ------------------------------------------------------------------ */

export function ActiveInvestments(props: ViewProps) {
  const list = investments(props.transactions).filter((t) => t.status !== "rejected");
  const total = sum(list.filter((t) => t.status === "approved"));
  return (
    <div className={styles.stack}>
      <div className={styles.hero}>
        <div>
          <h1>Investment plans</h1>
          <p>All plans</p>
        </div>
        <div className={styles.heroBalance}>
          <span className={styles.gold}>
            <Icon name="coinCircle" size={20} />
          </span>
          <div>
            <small>Total investments</small>
            <strong>{money(total)}</strong>
          </div>
        </div>
      </div>
      <Card>
        {list.length ? (
          <div className={styles.investList}>
            {list.map((t) => (
              <div key={t.id} className={styles.investItem}>
                <span className={styles.planTileIcon}>
                  <Icon name="chartLine" size={22} />
                </span>
                <div>
                  <strong>{t.detail?.replace(/^\w+: /, "")}</strong>
                  <span className={styles.muted}>
                    {t.detail?.split(":")[0]} · started {t.date}
                    {t.settledAt
                      ? ` · completed ${t.settledAt.slice(0, 10)}`
                      : termDays(t.detail)
                        ? ` · ${termDays(t.detail)}-day term`
                        : ""}
                  </span>
                </div>
                <b>
                  {money(t.value ?? t.amount)}
                  {t.value !== undefined && t.value !== t.amount && (
                    <span className={styles.muted}>invested {money(t.amount)}</span>
                  )}
                </b>
                {t.settledAt ? (
                  <span className={`${styles.pill} ${styles.approved}`}>completed</span>
                ) : (
                  <StatusPill status={t.status} />
                )}
              </div>
            ))}
          </div>
        ) : (
          <Empty
            icon="alert"
            title="No investment plans"
            text="You do not have an investment plan at the moment."
            action={
              <button className={styles.accentButton} onClick={() => props.go("options")}>
                <Icon name="user" size={18} /> Buy a plan
              </button>
            }
          />
        )}
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stock investment                                                    */
/* ------------------------------------------------------------------ */

export function StockInvest(props: ViewProps) {
  const [query, setQuery] = useState("");
  const shown = stocks.filter((s) =>
    `${s.symbol} ${s.name}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className={styles.stack}>
      <PageHead title="Stock investment" sub="Invest in leading global companies — live prices from TradingView" />
      <label className={`${styles.search} ${styles.searchWide}`}>
        <Icon name="eye" size={18} />
        <input
          placeholder="Search stocks by company name or symbol…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <Feedback error={props.error} notice={props.notice} />
      <div className={styles.stockGrid}>
        {shown.map((s) => (
          <article key={s.symbol} className={styles.stockCard}>
            <div className={styles.stockChart}>
              <TradingView
                widget="mini-symbol-overview"
                height={190}
                credit={false}
                config={{
                  symbol: s.tv,
                  width: "100%",
                  height: "100%",
                  dateRange: "12M",
                  autosize: true,
                  chartOnly: false,
                  isTransparent: false,
                  colorTheme: "light",
                }}
              />
            </div>
            <div className={styles.stockBand}>
              <div>
                <h3>{s.name}</h3>
                <code>{s.tv}</code>
              </div>
            </div>
            <div className={styles.stockBody}>
              <p>{s.about}</p>
              <div className={styles.limitBoxes}>
                <div>
                  <span>Minimum</span>
                  <strong>{money(s.min)}</strong>
                </div>
                <div>
                  <span>Maximum</span>
                  <strong>{money(s.max)}</strong>
                </div>
              </div>
              <InvestInline
                {...props}
                detail={`Stock: ${s.symbol}`}
                min={s.min}
                max={s.max}
              />
            </div>
          </article>
        ))}
      </div>
      {!shown.length && (
        <Card>
          <Empty icon="inbox" title="No stocks found" text="Try another name or symbol." />
        </Card>
      )}
      <a
        className={styles.tvCreditBlock}
        href="https://www.tradingview.com/"
        target="_blank"
        rel="noopener nofollow"
      >
        Charts and prices by TradingView
      </a>
    </div>
  );
}

function InvestInline(
  props: ViewProps & { detail: string; min: number; max: number },
) {
  return (
    <form
      className={styles.inlineInvest}
      onSubmit={submitWith((form) => props.onRequest("investment", form))}
    >
      <input type="hidden" name="detail" value={props.detail} />
      <label>
        <span>Investment amount</span>
        <div className={styles.amountInputSmall}>
          <b>$</b>
          <input
            name="amount"
            type="number"
            min={props.min}
            max={props.max}
            step="0.01"
            placeholder="Enter amount"
            required
          />
        </div>
      </label>
      <button className={styles.greenButton} disabled={props.busy}>
        Invest
      </button>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Stock market                                                        */
/* ------------------------------------------------------------------ */

export function StockMarket(props: ViewProps) {
  const [symbol, setSymbol] = useState(stocks[0].tv);
  const mine = investments(props.transactions, "Stock:");
  const quotes = useMemo(
    () => ({
      width: "100%",
      height: "100%",
      showSymbolLogo: true,
      symbolsGroups: [
        {
          name: "US stocks",
          originalName: "US stocks",
          symbols: stocks.map((s) => ({ name: s.tv, displayName: s.name })),
        },
      ],
    }),
    [],
  );
  return (
    <div className={styles.stack}>
      <PageHead
        title="Stock market"
        sub="Live quotes from major US exchanges"
        actions={
          <button className={styles.accentButton} onClick={() => props.go("stockInvest")}>
            <Icon name="briefcase" size={18} /> Invest in stocks
          </button>
        }
      />
      <div className={styles.stats}>
        <Stat label="Available balance" value={money(available(props))} icon="wallet" />
        <Stat
          label="Invested in stocks"
          value={money(sum(mine.filter((t) => t.status === "approved")))}
          icon="chartLine"
          tone="info"
        />
        <Stat
          label="Pending requests"
          value={String(mine.filter((t) => t.status === "pending").length)}
          icon="clock"
          tone="warning"
        />
      </div>
      <Card>
        <TradingView
          widget="ticker-tape"
          height={46}
          credit={false}
          config={{
            symbols: stocks.slice(0, 10).map((s) => ({ proName: s.tv, title: s.symbol })),
            showSymbolLogo: true,
            displayMode: "adaptive",
          }}
        />
      </Card>
      <div className={styles.marketGrid}>
        <Card title="Available stocks">
          <div className={styles.symbolList}>
            {stocks.map((s) => (
              <button
                key={s.symbol}
                className={symbol === s.tv ? styles.symbolOn : ""}
                onClick={() => setSymbol(s.tv)}
              >
                <strong>{s.symbol}</strong>
                <span>{s.name}</span>
              </button>
            ))}
          </div>
        </Card>
        <Card title="Live quotes">
          <div className={styles.cardBody}>
            <TradingView widget="market-quotes" height={520} config={quotes} />
          </div>
        </Card>
      </div>
      <Card title="Market overview">
        <div className={styles.cardBody}>
          <TradingView
            widget="advanced-chart"
            height={520}
            config={{
              autosize: true,
              symbol,
              interval: "D",
              timezone: "Etc/UTC",
              style: "1",
              allow_symbol_change: true,
              support_host: "https://www.tradingview.com",
            }}
          />
        </div>
      </Card>
      <Card title="Recent stock investments">
        <TransactionTable
          rows={mine}
          empty={
            <Empty
              icon="folder"
              title="No investments yet"
              text="Invest in a stock to see your history here"
            />
          }
        />
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Crypto                                                              */
/* ------------------------------------------------------------------ */

export function CryptoMarket(props: ViewProps) {
  const [coin, setCoin] = useState(cryptoAssets[0].symbol);
  const asset = cryptoAssets.find((c) => c.symbol === coin)!;
  const mine = investments(props.transactions, "Crypto:");
  return (
    <div className={styles.stack}>
      <PageHead
        title="Crypto markets"
        sub="Live Bitcoin, Ethereum and altcoin prices"
        actions={
          <button className={styles.darkButton} onClick={() => props.go("history")}>
            <Icon name="history" size={18} /> Orders
          </button>
        }
      />
      <div className={styles.stats}>
        <Stat
          label="Invested in crypto"
          value={money(sum(mine.filter((t) => t.status === "approved")))}
          icon="chartLine"
        />
        <Stat label="Available balance" value={money(available(props))} icon="wallet" tone="info" />
        <Stat
          label="Pending requests"
          value={String(mine.filter((t) => t.status === "pending").length)}
          icon="clock"
          tone="warning"
        />
      </div>
      <Card>
        <TradingView
          widget="ticker-tape"
          height={46}
          credit={false}
          config={{
            symbols: cryptoAssets.map((c) => ({ proName: c.tv, title: c.symbol })),
            showSymbolLogo: true,
            displayMode: "adaptive",
          }}
        />
      </Card>
      <div className={styles.marketGrid}>
        <Card title="Invest in crypto" icon="bitcoin">
          <div className={styles.cardBody}>
            <div className={styles.coinPicker}>
              {cryptoAssets.map((c) => (
                <button
                  key={c.symbol}
                  className={coin === c.symbol ? styles.symbolOn : ""}
                  onClick={() => setCoin(c.symbol)}
                >
                  <strong>{c.symbol}</strong>
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
            <div className={styles.chips}>
              <span>Min: {money(asset.min)}</span>
              <span>Max: {money(asset.max)}</span>
            </div>
            <Feedback error={props.error} notice={props.notice} />
            <InvestInline
              {...props}
              detail={`Crypto: ${asset.symbol}`}
              min={asset.min}
              max={asset.max}
            />
          </div>
        </Card>
        <Card title={`${asset.name} chart`} icon="chartLine">
          <div className={styles.cardBody}>
            <TradingView
              widget="advanced-chart"
              height={420}
              config={{
                autosize: true,
                symbol: asset.tv,
                interval: "60",
                timezone: "Etc/UTC",
                style: "1",
                allow_symbol_change: false,
                hide_side_toolbar: true,
                support_host: "https://www.tradingview.com",
              }}
            />
          </div>
        </Card>
      </div>
      <Card title="Crypto market" icon="trending">
        <div className={styles.cardBody}>
          <TradingView
            widget="screener"
            height={620}
            config={{
              width: "100%",
              height: "100%",
              defaultColumn: "overview",
              screener_type: "crypto_mkt",
              displayCurrency: "USD",
            }}
          />
        </div>
      </Card>
      <Card title="Recent crypto investments" icon="history">
        <TransactionTable
          rows={mine}
          empty={<Empty icon="inbox" title="No recent trades" text="Your crypto investments will appear here" />}
        />
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Returns history                                                     */
/* ------------------------------------------------------------------ */

export function ReturnsHistory({ transactions }: ViewProps) {
  const rows = transactions.filter(
    (t) => t.type === "profit" || t.type === "loss" || t.type === "maturity",
  );
  const profits = rows.filter((t) => t.type === "profit");
  const net = profits.reduce((s, t) => s + t.amount, 0) -
    rows.filter((t) => t.type === "loss").reduce((s, t) => s + t.amount, 0);
  const last = rows.find((t) => t.type !== "maturity");
  return (
    <div className={styles.stack}>
      <PageHead icon="trending" title="Your returns history" sub="Actual results of your investments" />
      <Card title="Return on investment history" icon="cube">
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Plan</th>
                <th>Amount</th>
                <th>Type</th>
                <th>Date created</th>
              </tr>
            </thead>
            {rows.length > 0 && (
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.method}</strong>
                      {t.detail && <span className={styles.muted}>{t.detail}</span>}
                    </td>
                    <td className={isCredit(t.type) ? styles.credit : styles.debit}>
                      {isCredit(t.type) ? "+" : "−"}
                      {money(t.amount)}
                    </td>
                    <td>{typeLabel[t.type]}</td>
                    <td>{t.date}</td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
          {rows.length === 0 && (
            <Empty
              icon="inbox"
              title="No returns history found"
              text="Profits, losses and completed plans appear here once they are recorded."
            />
          )}
        </div>
      </Card>
      <div className={styles.stats}>
        <Stat
          label="Last result"
          value={last ? `${last.type === "loss" ? "−" : "+"}${money(last.amount)}` : money(0)}
          icon="download"
          tone="success"
          note={last ? `${last.method} · ${last.date}` : "No results yet"}
        />
        <Stat label="Net profit to date" value={money(net)} icon="trending" tone="info" note={`${profits.length} profit payment(s)`} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Affiliate / referrals                                               */
/* ------------------------------------------------------------------ */

export function Affiliate(props: ViewProps & { referrals: number }) {
  const link = `${window.location.origin}/register?ref=${encodeURIComponent(props.user.username)}`;
  return (
    <div className={styles.stack}>
      <PageHead title="Refer friends" sub="Invite others to join Tradewithbitbay" />
      <div className={styles.hubGrid}>
        <Card title="Share your referral link" icon="send">
          <div className={styles.cardBody}>
            <p className={styles.lead}>
              Share your unique link. Anyone who signs up with it is recorded as
              your referral.
            </p>
            <div className={styles.linkRow}>
              <input value={link} readOnly aria-label="Referral link" />
              <CopyButton value={link} />
            </div>
            <div className={styles.grid2}>
              <div className={styles.infoTile}>
                <span>Your referral ID</span>
                <strong className={styles.accentText}>
                  {props.user.username}{" "}
                  <CopyButton value={props.user.username} label="" />
                </strong>
              </div>
              <div className={styles.infoTile}>
                <span>Your sponsor</span>
                <strong>
                  <Icon name="user" size={18} /> {props.user.referralId || "None"}
                </strong>
              </div>
            </div>
            <h3 className={styles.subhead}>How referrals work</h3>
            <div className={styles.how}>
              {[
                ["send", "Share your link", "Send your unique referral link to friends"],
                ["users", "Friends sign up", "They register and are linked to you"],
                ["chartLine", "Track progress", "See how many people joined with your link"],
              ].map(([icon, title, text]) => (
                <div key={title}>
                  <span>
                    <Icon name={icon as IconName} size={22} />
                  </span>
                  <strong>{title}</strong>
                  <p>{text}</p>
                </div>
              ))}
            </div>
          </div>
        </Card>
        <Card title="Referral statistics" icon="chartLine">
          <div className={styles.cardBody}>
            <div className={styles.infoTile}>
              <span>Total referrals</span>
              <strong className={styles.big}>
                {props.referrals} <small>users</small>
              </strong>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
