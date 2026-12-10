"use client";

import { useEffect, useState } from "react";
import { Icon, type IconName } from "../Icon";
import { Feedback, Field } from "../Portal";
import { interestCategories, money, type LinkedWallet, type Listing } from "@/lib/client";
import { Card, CopyButton, Empty, PageHead, Stat, TransactionTable, type ViewProps } from "./Views";
import styles from "./views.module.css";
import own from "./products.module.css";

/* ------------------------------------------------------------------ */
/* Connect wallet                                                      */
/* ------------------------------------------------------------------ */

/** EIP-1193 provider, as exposed by browser wallets. */
type Provider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};
type Detected = {
  info: { uuid: string; name: string; icon: string; rdns: string };
  provider: Provider;
};

/** Well-known wallets offered as install links when not detected. */
const popular = [
  { rdns: "io.metamask", name: "MetaMask", about: "Browser extension & mobile", color: "#f6851b", url: "https://metamask.io/download/" },
  { rdns: "com.trustwallet.app", name: "Trust Wallet", about: "Multi-chain wallet", color: "#3375bb", url: "https://trustwallet.com/browser-extension" },
  { rdns: "com.coinbase.wallet", name: "Coinbase Wallet", about: "Self-custody wallet", color: "#0052ff", url: "https://www.coinbase.com/wallet/downloads" },
  { rdns: "app.phantom", name: "Phantom", about: "Solana & EVM wallet", color: "#ab9ff2", url: "https://phantom.com/download" },
  { rdns: "io.rabby", name: "Rabby", about: "EVM browser wallet", color: "#7084ff", url: "https://rabby.io/" },
];

/**
 * Finds wallets installed in this browser via EIP-6963, falling back to a
 * legacy `window.ethereum` injection.
 */
function useDetectedWallets() {
  const [wallets, setWallets] = useState<Detected[]>([]);
  useEffect(() => {
    const found = new Map<string, Detected>();
    const onAnnounce = (event: Event) => {
      const detail = (event as CustomEvent<Detected>).detail;
      if (!detail?.info?.uuid || found.has(detail.info.rdns)) return;
      found.set(detail.info.rdns, detail);
      setWallets([...found.values()]);
    };
    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    const legacy = window.setTimeout(() => {
      const injected = (window as unknown as { ethereum?: Provider }).ethereum;
      if (!found.size && injected) {
        found.set("injected", {
          info: { uuid: "injected", name: "Browser wallet", icon: "", rdns: "injected" },
          provider: injected,
        });
        setWallets([...found.values()]);
      }
    }, 600);
    return () => {
      window.removeEventListener("eip6963:announceProvider", onAnnounce);
      window.clearTimeout(legacy);
    };
  }, []);
  return wallets;
}

const toHex = (text: string) =>
  `0x${Array.from(new TextEncoder().encode(text), (b) => b.toString(16).padStart(2, "0")).join("")}`;

const shortAddress = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;

export function WalletView(props: ViewProps) {
  const detected = useDetectedWallets();
  const [linked, setLinked] = useState<LinkedWallet[]>(props.user.wallets ?? []);
  const [working, setWorking] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const installed = new Set(detected.map((w) => w.info.rdns));

  async function connect(wallet: Detected) {
    setWorking(wallet.info.name);
    setError("");
    setNotice("");
    try {
      const accounts = (await wallet.provider.request({
        method: "eth_requestAccounts",
      })) as string[];
      const address = accounts?.[0];
      if (!address) throw new Error("No account was shared by the wallet.");

      const challenge = await fetch(`/api/wallet?address=${address}`, { cache: "no-store" });
      const { message, error: challengeError } = await challenge.json();
      if (!challenge.ok) throw new Error(challengeError);

      const signature = await wallet.provider.request({
        method: "personal_sign",
        params: [toHex(message), address],
      });
      const response = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, signature, walletName: wallet.info.name }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setLinked(data.wallets);
      setNotice(`${wallet.info.name} connected: ${shortAddress(address)}`);
      props.onRefresh();
    } catch (reason) {
      const code = (reason as { code?: number }).code;
      setError(
        code === 4001
          ? "You cancelled the request in your wallet."
          : reason instanceof Error && reason.message
            ? reason.message
            : "The wallet couldn't be connected.",
      );
    } finally {
      setWorking("");
    }
  }

  async function unlink(address: string) {
    const response = await fetch(`/api/wallet?address=${address}`, { method: "DELETE" });
    if (response.ok) {
      setLinked((await response.json()).wallets);
      setNotice("Wallet removed.");
      props.onRefresh();
    }
  }

  return (
    <div className={styles.stack}>
      <PageHead
        icon="scan"
        title="Connect a wallet"
        sub="Link a wallet you own to use it for withdrawals"
      />
      <div className={styles.hubGrid}>
        <Card title="Select your wallet provider" icon="wallet">
          <div className={styles.cardBody}>
            <Feedback error={error} notice={notice} />
            {detected.length > 0 && (
              <>
                <p className={own.groupLabel}>Detected in this browser</p>
                {detected.map((wallet) => (
                  <button
                    key={wallet.info.uuid}
                    className={own.walletRow}
                    onClick={() => void connect(wallet)}
                    disabled={Boolean(working)}
                  >
                    {wallet.info.icon ? (
                      // Icons are data: URIs supplied by the wallet itself.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={wallet.info.icon} alt="" className={own.walletIcon} />
                    ) : (
                      <span className={own.walletIcon}>
                        <Icon name="wallet" size={20} />
                      </span>
                    )}
                    <div>
                      <strong>{wallet.info.name}</strong>
                      <span>
                        {working === wallet.info.name ? "Check your wallet…" : "Installed · click to connect"}
                      </span>
                    </div>
                    <Icon name="chevron" size={18} />
                  </button>
                ))}
              </>
            )}

            <p className={own.groupLabel}>Popular</p>
            {popular
              .filter((wallet) => !installed.has(wallet.rdns))
              .map((wallet) => (
                <a
                  key={wallet.rdns}
                  className={own.walletRow}
                  href={wallet.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className={own.walletIcon} style={{ background: wallet.color }}>
                    {wallet.name.slice(0, 1)}
                  </span>
                  <div>
                    <strong>{wallet.name}</strong>
                    <span>{wallet.about} · not installed</span>
                  </div>
                  <em className={own.install}>Install</em>
                </a>
              ))}

            <div className={`${own.walletRow} ${own.disabled}`}>
              <span className={own.walletIcon} style={{ background: "#3b99fc" }}>
                <Icon name="scan" size={20} />
              </span>
              <div>
                <strong>WalletConnect</strong>
                <span>Connect a mobile wallet by QR code</span>
              </div>
              <em className={own.soon}>Coming soon</em>
            </div>

            <p className={own.safety}>
              <Icon name="shieldCheck" size={18} />
              Connecting only shares your public address and asks you to sign a
              free message. We will never ask for your recovery phrase or
              private key — anyone who does is trying to steal your funds.
            </p>
          </div>
        </Card>

        <Card title="Your linked wallets" icon="shield">
          <div className={styles.cardBody}>
            {linked.length ? (
              linked.map((wallet) => (
                <div key={wallet.address} className={own.linked}>
                  <div>
                    <strong>{wallet.walletName}</strong>
                    <code title={wallet.address}>{shortAddress(wallet.address)}</code>
                    <span>Verified {new Date(wallet.linkedAt).toLocaleDateString()}</span>
                  </div>
                  <div className={own.linkedActions}>
                    <CopyButton value={wallet.address} label="" />
                    <button
                      className={own.remove}
                      onClick={() => void unlink(wallet.address)}
                      aria-label={`Remove ${wallet.walletName}`}
                    >
                      <Icon name="x" size={16} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <Empty
                icon="wallet"
                title="No wallets linked"
                text="Connect a wallet to pick it on the Withdraw page instead of pasting an address."
              />
            )}
            {linked.length > 0 && (
              <button className={styles.linkButton} onClick={() => props.go("withdraw")}>
                Withdraw to a linked wallet <Icon name="chevron" size={14} />
              </button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Copy trading & bots (launch lists)                                  */
/* ------------------------------------------------------------------ */

type Product = "copy" | "bot";

const productCopy: Record<
  Product,
  {
    title: string;
    sub: string;
    icon: IconName;
    banner: string;
    cards: Record<string, { icon: IconName; text: string }>;
    steps: [string, string][];
  }
> = {
  copy: {
    title: "Expert traders",
    sub: "Copy trades from experienced traders",
    icon: "trending",
    banner:
      "Copy trading is launching soon. We're onboarding traders now and will publish each one's verified track record here. Join a list to be told as soon as traders in that category are available.",
    cards: {
      "Low risk": { icon: "shieldCheck", text: "Traders focused on steady, capital-preserving strategies with smaller position sizes." },
      "Medium risk": { icon: "target", text: "A balance of growth and protection, mixing longer-term positions with active trades." },
      "High risk": { icon: "zap", text: "Aggressive strategies chasing bigger moves. Larger swings in both directions." },
    },
    steps: [
      ["Choose a trader", "Compare verified results, risk level and minimum amounts."],
      ["Set your amount", "Decide how much of your balance to allocate."],
      ["Trades are mirrored", "Their positions are copied to your account in proportion."],
      ["Track and stop anytime", "Follow every trade in your history and stop copying when you like."],
    ],
  },
  bot: {
    title: "Trading bots",
    sub: "Automated strategies that trade around the clock",
    icon: "bot",
    banner:
      "Trading bots are launching soon. Each bot will be listed with its strategy, settings and verified history. Join a list to be told when bots in that style go live.",
    cards: {
      Scalping: { icon: "zap", text: "Many small, quick trades that aim to capture tiny price moves." },
      "Day trading": { icon: "clock", text: "Positions opened and closed within the same day, no overnight exposure." },
      "Swing trading": { icon: "chartLine", text: "Holds positions for days to weeks to ride medium-term trends." },
    },
    steps: [
      ["Pick a strategy", "Choose a bot whose style and risk suit you."],
      ["Subscribe", "Allocate part of your balance to the bot."],
      ["It trades 24/7", "The bot follows its rules around the clock."],
      ["Review results", "See every trade it makes and unsubscribe whenever you want."],
    ],
  },
};

function useLaunchLists() {
  const [joined, setJoined] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    async function load() {
      const response = await fetch("/api/interest", { cache: "no-store" });
      if (response.ok && active) setJoined((await response.json()).joined);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);
  async function join(product: Product, category: string) {
    const response = await fetch("/api/interest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product, category }),
    });
    if (response.ok) setJoined((await response.json()).joined);
  }
  return { joined, join };
}

function useListings() {
  const [listings, setListings] = useState<Listing[] | null>(null);
  useEffect(() => {
    let active = true;
    async function load() {
      const response = await fetch("/api/listings", { cache: "no-store" });
      const data = response.ok ? await response.json() : { listings: [] };
      if (active) setListings(data.listings);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);
  return listings;
}

const badgeColors = ["#7c3aed", "#2563eb", "#059669", "#d97706", "#db2777", "#0891b2"];
const badgeColor = (name: string) =>
  badgeColors[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % badgeColors.length];
const monogram = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

function ListingCard(props: ViewProps & { listing: Listing }) {
  const { listing } = props;
  const hasStats = [listing.roi, listing.winRate, listing.trades].some((n) => n !== undefined);
  return (
    <article className={own.productCard}>
      <header>
        <span className={own.avatar} style={{ background: badgeColor(listing.name) }}>
          {monogram(listing.name)}
        </span>
        <div>
          <h3>{listing.name}</h3>
          <p className={own.meta}>
            <Icon name="clock" size={14} /> {listing.frequency}
          </p>
          <span className={own.tag}>{listing.category}</span>
        </div>
      </header>
      <div className={own.productBody}>
        {hasStats && (
          <>
            <div className={own.statRow}>
              <div>
                <span>
                  <Icon name="trending" size={14} /> ROI
                </span>
                <strong className={own.green}>
                  {listing.roi !== undefined ? `${listing.roi}%` : "—"}
                </strong>
              </div>
              <div>
                <span>
                  <Icon name="target" size={14} /> Win rate
                </span>
                <strong className={own.purple}>
                  {listing.winRate !== undefined ? `${listing.winRate}%` : "—"}
                </strong>
              </div>
              <div>
                <span>
                  <Icon name="chartLine" size={14} /> Trades
                </span>
                <strong>{listing.trades?.toLocaleString() ?? "—"}</strong>
              </div>
            </div>
            <p className={own.source}>
              Source: {listing.statsSource} · as of {listing.statsAsOf}. Past
              performance doesn&apos;t guarantee future results.
            </p>
          </>
        )}
        <div className={own.descBox}>
          <p>{listing.description}</p>
          <span>
            {money(listing.min)} – {money(listing.max)}
          </span>
        </div>
        <form
          className={own.allocate}
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            void props.onRequest("investment", new FormData(form)).then((ok) => {
              if (ok) form.reset();
            });
          }}
        >
          <input type="hidden" name="ref" value={listing.id} />
          <label className={own.amount}>
            <b>$</b>
            <input
              name="amount"
              type="number"
              min={listing.min}
              max={listing.max}
              step="0.01"
              placeholder={`Amount (min ${money(listing.min)})`}
              aria-label={`Amount for ${listing.name}`}
              required
            />
          </label>
          <button className={styles.blockButton} disabled={props.busy}>
            <Icon name="arrowRight" size={18} />{" "}
            {listing.product === "copy" ? "Copy this trader" : "Subscribe now"}
          </button>
        </form>
      </div>
    </article>
  );
}

export function ProductLaunch(props: ViewProps & { product: Product }) {
  const { product } = props;
  const copy = productCopy[product];
  const categories = interestCategories[product] as readonly string[];
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [showMine, setShowMine] = useState(false);
  const { joined, join } = useLaunchLists();
  const listings = (useListings() ?? []).filter((l) => l.product === product);
  const inFilter = (category: string) => filter === "All" || category === filter;
  const shown = listings.filter(
    (l) =>
      inFilter(l.category) &&
      `${l.name} ${l.description}`.toLowerCase().includes(query.toLowerCase()),
  );
  const waiting = categories.filter(
    (c) => inFilter(c) && !listings.some((l) => l.category === c),
  );
  const mine = props.transactions.filter((t) => t.ref && t.detail?.startsWith(product === "copy" ? "Copy:" : "Bot:"));
  const noun = product === "copy" ? "traders" : "bots";

  return (
    <div className={styles.stack}>
      <PageHead
        icon={copy.icon}
        title={copy.title}
        sub={copy.sub}
        actions={
          product === "copy" ? (
            <button className={styles.accentButton} onClick={() => props.go("copyHistory")}>
              <Icon name="copy" size={18} /> My trades
            </button>
          ) : (
            <button className={styles.accentButton} onClick={() => setShowMine(!showMine)}>
              <Icon name="history" size={18} /> My subscriptions
            </button>
          )
        }
      />

      {showMine && (
        <Card title="My subscriptions" icon="bot">
          <TransactionTable
            rows={mine}
            empty={<Empty icon="bot" title="No subscriptions yet" text="Bots you subscribe to will appear here." />}
          />
        </Card>
      )}

      {listings.length === 0 && (
        <div className={own.banner}>
          <Icon name="clock" size={22} />
          <p>{copy.banner}</p>
        </div>
      )}

      {listings.length > 0 && (
        <label className={`${styles.search} ${styles.searchWide}`}>
          <Icon name="eye" size={18} />
          <input
            placeholder={`Search ${noun}…`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      )}

      <div className={own.filters}>
        {["All", ...categories].map((c) => (
          <button key={c} className={filter === c ? own.filterOn : ""} onClick={() => setFilter(c)}>
            {c}
          </button>
        ))}
      </div>

      <Feedback error={props.error} notice={props.notice} />

      {shown.length > 0 && (
        <div className={own.productGrid}>
          {shown.map((listing) => (
            <ListingCard key={listing.id} {...props} listing={listing} />
          ))}
        </div>
      )}

      {listings.length > 0 && query && shown.length === 0 && (
        <Card>
          <Empty icon="inbox" title={`No ${noun} found`} text="Try another name or filter." />
        </Card>
      )}

      {waiting.length > 0 && !query && (
        <>
          {listings.length > 0 && <h3 className={own.sectionLabel}>Coming soon</h3>}
          <div className={own.productGrid}>
            {waiting.map((category) => {
              const card = copy.cards[category];
              const onList = joined.includes(`${product}:${category}`);
              return (
                <article key={category} className={own.productCard}>
                  <header>
                    <span className={own.productIcon}>
                      <Icon name={card.icon} size={26} />
                    </span>
                    <div>
                      <h3>
                        {category} {noun}
                      </h3>
                      <span className={own.tag}>Launching soon</span>
                    </div>
                  </header>
                  <div className={own.productBody}>
                    <p>{card.text}</p>
                    <ul className={own.willShow}>
                      <li>Verified performance history</li>
                      <li>Risk level and strategy details</li>
                      <li>Minimum and maximum amounts</li>
                    </ul>
                    <button
                      className={onList ? own.joined : styles.blockButton}
                      disabled={onList}
                      onClick={() => void join(product, category)}
                    >
                      {onList ? (
                        <>
                          <Icon name="check" size={18} /> You&apos;re on the list
                        </>
                      ) : (
                        <>
                          <Icon name="bell" size={18} /> Notify me when it launches
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <Card title={`How ${product === "copy" ? "copy trading" : "trading bots"} work`} icon="target">
        <div className={own.howGrid}>
          {copy.steps.map(([title, text], index) => (
            <div key={title}>
              <span>{index + 1}</span>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function CopyHistory(props: ViewProps) {
  const copies = props.transactions.filter((t) => t.ref && t.detail?.startsWith("Copy:"));
  const active = copies.filter((t) => t.status === "approved");
  return (
    <div className={styles.stack}>
      <PageHead
        icon="chartLine"
        title="My trade history"
        sub="Track all your copy-trading activity"
        actions={
          <button className={styles.accentButton} onClick={() => props.go("copy")}>
            <Icon name="copy" size={18} /> Traders
          </button>
        }
      />
      <div className={styles.stats}>
        <Stat label="Traders copied" value={String(active.length)} icon="users" />
        <Stat
          label="Total allocated"
          value={money(active.reduce((sum, t) => sum + t.amount, 0))}
          icon="coinCircle"
          tone="info"
        />
        <Stat
          label="Pending requests"
          value={String(copies.filter((t) => t.status === "pending").length)}
          icon="clock"
          tone="warning"
        />
      </div>
      <Card title="Copy allocations" icon="history">
        <TransactionTable
          rows={copies}
          empty={
            <Empty
              icon="chartLine"
              title="No trades yet"
              text="Choose an expert trader to start copy trading."
              action={
                <button className={styles.accentButton} onClick={() => props.go("copy")}>
                  <Icon name="bot" size={18} /> Browse expert traders
                </button>
              }
            />
          }
        />
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Admin: launch lists                                                 */
/* ------------------------------------------------------------------ */

type InterestRow = {
  id: string;
  product: Product;
  category: string;
  date: string;
  name: string;
  email: string;
};

export function LaunchLists() {
  const [rows, setRows] = useState<InterestRow[] | null>(null);
  useEffect(() => {
    let active = true;
    async function load() {
      const response = await fetch("/api/admin/interests", { cache: "no-store" });
      const data = response.ok ? await response.json() : { interests: [] };
      if (active) setRows(data.interests);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const count = (product: Product) => rows?.filter((r) => r.product === product).length ?? 0;
  return (
    <div className={styles.stack}>
      <PageHead icon="bell" title="Launch lists" sub="Clients waiting for copy trading and bots" />
      <div className={styles.stats}>
        <Stat label="Copy trading sign-ups" value={String(count("copy"))} icon="users" />
        <Stat label="Trading bot sign-ups" value={String(count("bot"))} icon="bot" tone="info" />
      </div>
      <Card>
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Client</th>
                <th>Product</th>
                <th>Category</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {(rows ?? []).map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{r.name}</strong>
                    <span className={styles.muted}>{r.email}</span>
                  </td>
                  <td>{r.product === "copy" ? "Copy trading" : "Trading bots"}</td>
                  <td>{r.category}</td>
                  <td>{new Date(r.date).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows?.length === 0 && (
            <Empty icon="inbox" title="No sign-ups yet" text="Clients who ask to be notified will appear here." />
          )}
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Admin: copy-trading & bot listings                                  */
/* ------------------------------------------------------------------ */

export function ListingsAdmin() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [editing, setEditing] = useState<Listing | null>(null);
  const [product, setProduct] = useState<Product>("copy");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const response = await fetch("/api/admin/listings", { cache: "no-store" });
      if (response.ok && active) setListings((await response.json()).listings);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  async function send(url: string, method: string, body?: unknown) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Something went wrong.");
      setListings(data.listings);
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Something went wrong.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function startEdit(listing: Listing | null) {
    setEditing(listing);
    setProduct(listing?.product ?? "copy");
    setError("");
    setNotice("");
  }

  const categories = interestCategories[product] as readonly string[];

  return (
    <div className={styles.stack}>
      <PageHead
        icon="users"
        title="Traders & bots"
        sub="Listings shown on the Copy Trading and Bot Trading pages"
      />
      <div className={own.adminGrid}>
        <Card title={editing ? `Edit ${editing.name}` : "Add a listing"} icon="briefcase">
          <form
            key={editing?.id ?? "new"}
            className={`${styles.cardBody} ${own.listingForm}`}
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const body = {
                ...Object.fromEntries(new FormData(form).entries()),
                active: (form.elements.namedItem("active") as HTMLInputElement).checked,
              };
              void send(
                editing ? `/api/admin/listings/${editing.id}` : "/api/admin/listings",
                editing ? "PATCH" : "POST",
                body,
              ).then((ok) => {
                if (!ok) return;
                setNotice(editing ? "Listing updated." : "Listing added.");
                if (!editing) form.reset();
                setEditing(null);
              });
            }}
          >
            <Feedback error={error} notice={notice} />
            <div className={own.pair}>
              <Field label="Type">
                <select
                  name="product"
                  value={product}
                  onChange={(event) => setProduct(event.target.value as Product)}
                >
                  <option value="copy">Copy trader</option>
                  <option value="bot">Trading bot</option>
                </select>
              </Field>
              <Field label={product === "copy" ? "Risk level" : "Strategy"}>
                <select
                  name="category"
                  key={product}
                  defaultValue={editing?.product === product ? editing.category : categories[0]}
                >
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div className={own.pair}>
              <Field label="Name *">
                <input name="name" defaultValue={editing?.name} maxLength={60} required />
              </Field>
              <Field label="Trades how often">
                <input name="frequency" defaultValue={editing?.frequency ?? "Daily"} placeholder="Hourly, Daily…" />
              </Field>
            </div>
            <Field label="Description *">
              <textarea
                name="description"
                defaultValue={editing?.description}
                maxLength={600}
                rows={3}
                required
              />
            </Field>
            <div className={own.pair}>
              <Field label="Minimum ($) *">
                <input name="min" type="number" min="1" step="0.01" defaultValue={editing?.min} required />
              </Field>
              <Field label="Maximum ($) *">
                <input name="max" type="number" min="1" step="0.01" defaultValue={editing?.max} required />
              </Field>
            </div>
            <fieldset className={own.fieldset}>
              <legend>Track record (optional — only real, checkable figures)</legend>
              <div className={own.triple}>
                <Field label="ROI %">
                  <input name="roi" type="number" step="0.01" defaultValue={editing?.roi} />
                </Field>
                <Field label="Win rate %">
                  <input name="winRate" type="number" min="0" max="100" step="0.1" defaultValue={editing?.winRate} />
                </Field>
                <Field label="Trades">
                  <input name="trades" type="number" min="0" step="1" defaultValue={editing?.trades} />
                </Field>
              </div>
              <div className={own.pair}>
                <Field label="Source">
                  <input
                    name="statsSource"
                    defaultValue={editing?.statsSource}
                    placeholder="e.g. Myfxbook verified account"
                  />
                </Field>
                <Field label="Verified on">
                  <input name="statsAsOf" type="date" defaultValue={editing?.statsAsOf} />
                </Field>
              </div>
            </fieldset>
            <label className={own.checkRow}>
              <input type="checkbox" name="active" defaultChecked={editing?.active ?? true} /> Show to
              clients
            </label>
            <button className={styles.blockButton} disabled={busy}>
              {busy ? "Saving…" : editing ? "Save changes" : "Add listing"}
            </button>
            {editing && (
              <button type="button" className={styles.linkButton} onClick={() => startEdit(null)}>
                Cancel editing
              </button>
            )}
          </form>
        </Card>

        <Card title={`All listings (${listings.length})`} icon="folder">
          <div className={styles.cardBody}>
            {listings.length ? (
              listings.map((listing) => (
                <div
                  key={listing.id}
                  className={`${own.adminRow} ${listing.active ? "" : own.hidden}`}
                >
                  <span className={own.avatar} style={{ background: badgeColor(listing.name) }}>
                    {monogram(listing.name)}
                  </span>
                  <div>
                    <strong>{listing.name}</strong>
                    <span>
                      {listing.product === "copy" ? "Copy trader" : "Bot"} · {listing.category} ·{" "}
                      {money(listing.min)}–{money(listing.max)}
                      {listing.active ? "" : " · hidden"}
                    </span>
                  </div>
                  <div className={own.rowActions}>
                    <button onClick={() => startEdit(listing)}>Edit</button>
                    <button
                      onClick={() =>
                        void send(`/api/admin/listings/${listing.id}`, "PATCH", {
                          active: !listing.active,
                        })
                      }
                    >
                      {listing.active ? "Hide" : "Show"}
                    </button>
                    <button
                      className={own.danger}
                      onClick={() => {
                        if (window.confirm(`Delete ${listing.name}?`)) {
                          void send(`/api/admin/listings/${listing.id}`, "DELETE");
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <Empty
                icon="users"
                title="No listings yet"
                text="Add your first trader or bot. Until then clients see the launching-soon page."
              />
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
