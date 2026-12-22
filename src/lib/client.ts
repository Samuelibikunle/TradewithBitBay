export type User = {
  id: string;
  name: string;
  email: string;
  username: string;
  phone?: string;
  country: string;
  role: "client" | "admin";
  balance: number;
  referralId?: string;
  wallets?: LinkedWallet[];
  notifications?: Notice[];
};

/** A message to a client, e.g. a profit, loss or completed plan. */
export type Notice = {
  id: string;
  date: string;
  title: string;
  text: string;
  read?: boolean;
};

export type TransactionType =
  | "deposit"
  | "withdrawal"
  | "investment"
  | "transfer_in"
  | "transfer_out"
  | "profit"
  | "loss"
  | "maturity";

export type Transaction = {
  id: string;
  userId: string;
  name?: string;
  type: TransactionType;
  amount: number;
  status: "pending" | "approved" | "rejected";
  date: string;
  /** Payment method, e.g. "BTC" or "Account balance". */
  method?: string;
  /** Plan/asset invested in, wallet address, or transfer counterparty. */
  detail?: string;
  /**
   * Listing id for copy-trading / bot allocations; for profit, loss and
   * maturity records, the id of the investment they belong to.
   */
  ref?: string;
  /** Investments: when the admin approved it (ISO). */
  reviewedAt?: string;
  /** Investments: current value after recorded losses (defaults to amount). */
  value?: number;
  /** Investments: when the term ended and the value went back to the balance. */
  settledAt?: string;
};

/** Money moving into the client's balance or wealth (shown with "+"). */
export const isCredit = (type: TransactionType) =>
  type === "deposit" || type === "transfer_in" || type === "profit" || type === "maturity";

export const typeLabel: Record<TransactionType, string> = {
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  investment: "Investment",
  transfer_in: "Transfer received",
  transfer_out: "Transfer sent",
  profit: "Profit",
  loss: "Loss",
  maturity: "Plan completed",
};

/** Length in days of the plan an investment is in, if it has a fixed term. */
export function termDays(detail?: string) {
  const name = /^Plan: (.+)$/.exec(detail ?? "")?.[1];
  return plans.find((plan) => plan.name === name)?.days;
}

/**
 * A plan's actual result for a period, recorded by the admin and applied to
 * every client invested in that product by the settlement job.
 */
export type ReturnEntry = {
  id: string;
  /** The investment label, e.g. "Plan: Growth" or "Copy: Jane Doe". */
  product: string;
  /** Actual return for the period in percent; negative for a loss. */
  rate: number;
  /** Last day of the period (YYYY-MM-DD). */
  periodEnd: string;
  /** Where the figure comes from (statement, broker report…). */
  note: string;
  createdAt: string;
  appliedAt?: string;
  clients?: number;
  total?: number;
};

export type SettlementRun = {
  at: string;
  by: "cron" | "admin";
  returnsApplied: number;
  profit: number;
  loss: number;
  matured: number;
  maturedTotal: number;
};

/** Deposit / withdrawal rails. Wallet addresses come from the server env. */
export const paymentMethods = [
  { symbol: "USDT", name: "Tether (USDT)", network: "TRC20", color: "#26a17b", min: 50 },
  { symbol: "BTC", name: "Bitcoin", network: "Bitcoin", color: "#f7931a", min: 50 },
  { symbol: "ETH", name: "Ethereum", network: "ERC20", color: "#627eea", min: 50 },
  { symbol: "BANK", name: "Bank transfer", network: "Bank account", color: "#0ea5e9", min: 50 },
];

export const BANK_METHOD = "BANK";

/** The company's receiving bank account, shown on the deposit page. */
export type BankDetails = {
  bankName: string;
  accountName: string;
  accountNumber: string;
  routing?: string;
};

/** Stocks shown on the stock pages. `tv` is the TradingView symbol. */
export const stocks = [
  { symbol: "AAPL", tv: "NASDAQ:AAPL", name: "Apple Inc.", about: "Consumer electronics, software and services.", min: 250, max: 50_000 },
  { symbol: "MSFT", tv: "NASDAQ:MSFT", name: "Microsoft Corp.", about: "Software, cloud computing and AI services.", min: 250, max: 50_000 },
  { symbol: "NVDA", tv: "NASDAQ:NVDA", name: "NVIDIA Corp.", about: "GPUs and data-centre computing hardware.", min: 250, max: 50_000 },
  { symbol: "AMZN", tv: "NASDAQ:AMZN", name: "Amazon.com, Inc.", about: "E-commerce, logistics and AWS cloud.", min: 250, max: 50_000 },
  { symbol: "TSLA", tv: "NASDAQ:TSLA", name: "Tesla, Inc.", about: "Electric vehicles and energy storage.", min: 250, max: 50_000 },
  { symbol: "META", tv: "NASDAQ:META", name: "Meta Platforms", about: "Social media and digital advertising.", min: 250, max: 50_000 },
  { symbol: "BRK.B", tv: "NYSE:BRK.B", name: "Berkshire Hathaway", about: "Holding company with diversified businesses.", min: 500, max: 100_000 },
  { symbol: "JPM", tv: "NYSE:JPM", name: "JPMorgan Chase & Co.", about: "Banking and financial services.", min: 250, max: 50_000 },
  { symbol: "V", tv: "NYSE:V", name: "Visa Inc.", about: "Global card payments network.", min: 250, max: 50_000 },
  { symbol: "MA", tv: "NYSE:MA", name: "Mastercard Inc.", about: "Payment processing network.", min: 250, max: 50_000 },
  { symbol: "WMT", tv: "NASDAQ:WMT", name: "Walmart Inc.", about: "Retail stores and e-commerce.", min: 150, max: 30_000 },
  { symbol: "KO", tv: "NYSE:KO", name: "The Coca-Cola Company", about: "Beverages sold in 200+ countries.", min: 150, max: 30_000 },
  { symbol: "MCD", tv: "NYSE:MCD", name: "McDonald's Corp.", about: "Fast-food restaurants worldwide.", min: 150, max: 30_000 },
  { symbol: "NKE", tv: "NYSE:NKE", name: "Nike Inc.", about: "Athletic footwear and apparel.", min: 150, max: 30_000 },
  { symbol: "DIS", tv: "NYSE:DIS", name: "The Walt Disney Company", about: "Entertainment, parks and streaming.", min: 150, max: 30_000 },
  { symbol: "AMD", tv: "NASDAQ:AMD", name: "Advanced Micro Devices", about: "CPUs and GPUs for PCs and servers.", min: 150, max: 30_000 },
];

/** Crypto assets offered on the crypto page. */
export const cryptoAssets = [
  { symbol: "BTC", tv: "BINANCE:BTCUSDT", name: "Bitcoin", min: 100, max: 100_000 },
  { symbol: "ETH", tv: "BINANCE:ETHUSDT", name: "Ethereum", min: 100, max: 100_000 },
  { symbol: "SOL", tv: "BINANCE:SOLUSDT", name: "Solana", min: 100, max: 50_000 },
  { symbol: "BNB", tv: "BINANCE:BNBUSDT", name: "BNB", min: 100, max: 50_000 },
  { symbol: "XRP", tv: "BINANCE:XRPUSDT", name: "XRP", min: 100, max: 50_000 },
  { symbol: "ADA", tv: "BINANCE:ADAUSDT", name: "Cardano", min: 100, max: 50_000 },
];

/**
 * Everything a client can invest in, keyed by the label stored on the
 * transaction ("Plan: Growth", "Stock: AAPL", "Crypto: BTC").
 */
export function investmentTargets() {
  const targets = new Map<string, { min: number; max: number; days?: number }>();
  for (const plan of plans) targets.set(`Plan: ${plan.name}`, plan);
  for (const stock of stocks) targets.set(`Stock: ${stock.symbol}`, stock);
  for (const coin of cryptoAssets) targets.set(`Crypto: ${coin.symbol}`, coin);
  return targets;
}

export const countries = [
  "Nigeria",
  "Ghana",
  "Kenya",
  "South Africa",
  "Cameroon",
  "Benin",
  "Togo",
  "Egypt",
  "United Kingdom",
  "United States",
  "Canada",
  "Germany",
  "France",
  "India",
  "United Arab Emirates",
  "Other",
];

export const securityQuestions = [
  "What is your pet's name?",
  "What city were you born in?",
  "What was the name of your first school?",
  "What is your mother's maiden name?",
  "What was the make of your first car?",
];

export const plans = [
  { name: "Starter", tag: "Beginner · Crypto basket", min: 100, max: 999, days: 10, popular: false },
  { name: "Growth", tag: "Blue-chip equities", min: 1_000, max: 9_999, days: 14, popular: true },
  { name: "Pro Portfolio", tag: "Mixed · Managed", min: 10_000, max: 100_000, days: 21, popular: false },
];

/** Coins shown in the price ticker. `id` is the CoinGecko id. */
export const coins = [
  { symbol: "BTC", name: "Bitcoin", id: "bitcoin", color: "#f7931a" },
  { symbol: "ETH", name: "Ethereum", id: "ethereum", color: "#627eea" },
  { symbol: "USDT", name: "Tether", id: "tether", color: "#26a17b" },
  { symbol: "SOL", name: "Solana", id: "solana", color: "#14f195" },
  { symbol: "XRP", name: "XRP", id: "ripple", color: "#8b95a7" },
];

export type Quote = { symbol: string; price: number; change: number };

export const money = (amount: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);

export function initials(name: string) {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return first.slice(0, 2) || "?";
}

/** Launch-list categories for products that aren't live yet. */
export const interestCategories = {
  copy: ["Low risk", "Medium risk", "High risk"],
  bot: ["Scalping", "Day trading", "Swing trading"],
} as const;

export type LinkedWallet = { address: string; walletName: string; linkedAt: string };

/** A real copy-trader or trading bot, added by the admin. */
export type Listing = {
  id: string;
  product: "copy" | "bot";
  name: string;
  /** Risk level (copy) or strategy style (bot) — see interestCategories. */
  category: string;
  description: string;
  min: number;
  max: number;
  /** How often it trades, e.g. "Hourly", "Daily". */
  frequency: string;
  /** Track record. Optional; only shown together with its source. */
  roi?: number;
  winRate?: number;
  trades?: number;
  /** Where the numbers come from, e.g. "Myfxbook verified account". */
  statsSource?: string;
  /** Date the numbers were last checked (YYYY-MM-DD). */
  statsAsOf?: string;
  active: boolean;
  createdAt: string;
};

export const listingLabel = (listing: Pick<Listing, "product" | "name">) =>
  `${listing.product === "copy" ? "Copy" : "Bot"}: ${listing.name}`;
