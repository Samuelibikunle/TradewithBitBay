import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "redis";
import type { Listing, Notice, ReturnEntry, SettlementRun, TransactionType } from "./client";

export type Account = {
  id: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  passwordHash: string;
  balance: number;
  referralId?: string;
  securityQuestion?: string;
  securityAnswerHash?: string;
  /** Wallets the client proved they own by signing a message. */
  wallets?: LinkedWallet[];
  /** Set by an admin in Real Management; blocks sign-in and all account actions. */
  suspended?: boolean;
  /** ISO time the account was registered (missing on older accounts). */
  createdAt?: string;
  /** Messages to the client (profit, loss, completed plans), newest first. */
  notifications?: Notice[];
  /** One-time challenge for the next wallet signature. */
  walletNonce?: string;
};

export type LinkedWallet = {
  address: string;
  walletName: string;
  linkedAt: string;
};

/** A client asking to be told when a product (copy trading, bots) launches. */
export type Interest = {
  id: string;
  userId: string;
  product: "copy" | "bot";
  category: string;
  date: string;
};

export type Message = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  date: string;
};

export type Transaction = {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  status: "pending" | "approved" | "rejected";
  date: string;
  method?: string;
  detail?: string;
  ref?: string;
  reviewedAt?: string;
  value?: number;
  settledAt?: string;
};

export type Store = {
  users: Account[];
  transactions: Transaction[];
  messages?: Message[];
  interests?: Interest[];
  listings?: Listing[];
  returns?: ReturnEntry[];
  lastSettlement?: SettlementRun;
};

const dataDirectory = path.join(process.cwd(), ".data");
const dataFile = path.join(dataDirectory, "store.json");
let writeQueue: Promise<void> = Promise.resolve();

const emptyStore = (): Store => ({ users: [], transactions: [] });

/*
 * Storage backend. On Vercel the filesystem is read-only and not shared between
 * instances, so when REDIS_URL is set (Vercel's Redis integration sets it) the
 * store lives in Redis. Without it, .data/store.json is used for local work.
 */
const newRedisClient = (url: string) => createClient({ url });
type RedisClient = ReturnType<typeof newRedisClient>;
const redisUrl = process.env.REDIS_URL;
const globalRedis = globalThis as { twbRedis?: Promise<RedisClient> };

if (!redisUrl && process.env.VERCEL) {
  console.error(
    "REDIS_URL is not set: account data cannot be saved on Vercel. Connect a Redis database to the project.",
  );
}

/** One connection per server instance, reused across requests. */
function getRedis() {
  if (!redisUrl) return null;
  globalRedis.twbRedis ??= (async () => {
    const client = newRedisClient(redisUrl);
    client.on("error", (error) => console.error("Redis error", error));
    await client.connect();
    return client;
  })().catch((error) => {
    globalRedis.twbRedis = undefined;
    throw error;
  });
  return globalRedis.twbRedis;
}

const storeKey = "twb:store";
const versionKey = "twb:store:version";

/** Saves the new store only if nobody else saved since it was read. */
const compareAndSet = `
local current = redis.call("GET", KEYS[2])
if (current or "0") ~= ARGV[1] then return 0 end
redis.call("SET", KEYS[1], ARGV[2])
redis.call("SET", KEYS[2], tostring(tonumber(ARGV[1]) + 1))
return 1
`;

async function loadRedis(client: RedisClient) {
  const [raw, version] = await client.mGet([storeKey, versionKey]);
  const store = raw ? (JSON.parse(raw) as Store) : emptyStore();
  return { store, version: version ?? "0" };
}

async function loadStore(): Promise<Store> {
  try {
    return JSON.parse(await readFile(dataFile, "utf8")) as Store;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return emptyStore();
    }
    throw error;
  }
}

export async function readStore() {
  const redis = getRedis();
  if (redis) return (await loadRedis(await redis)).store;
  await writeQueue;
  return loadStore();
}

export function updateStore<T>(update: (store: Store) => T): Promise<T> {
  const redis = getRedis();
  if (redis) return redis.then((client) => updateRedis(client, update));

  const operation = writeQueue.then(async () => {
    const store = await loadStore();
    const result = update(store);
    await mkdir(dataDirectory, { recursive: true });
    const temporaryFile = `${dataFile}.${randomUUID()}.tmp`;
    await writeFile(temporaryFile, JSON.stringify(store), {
      encoding: "utf8",
      flag: "wx",
    });
    await rename(temporaryFile, dataFile);
    return result;
  });

  writeQueue = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}

async function updateRedis<T>(
  client: RedisClient,
  update: (store: Store) => T,
): Promise<T> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const { store, version } = await loadRedis(client);
    const result = update(store);
    const saved = await client.eval(compareAndSet, {
      keys: [storeKey, versionKey],
      arguments: [version, JSON.stringify(store)],
    });
    if (Number(saved) === 1) return result;
    await new Promise((resolve) => setTimeout(resolve, 20 + Math.random() * 80));
  }
  throw new Error("The store is busy. Please try again.");
}

export function publicAccount(account: Account) {
  const safeAccount = { ...account, role: "client" as const };
  delete (safeAccount as Partial<Account>).passwordHash;
  delete (safeAccount as Partial<Account>).securityAnswerHash;
  delete (safeAccount as Partial<Account>).walletNonce;
  return safeAccount;
}
