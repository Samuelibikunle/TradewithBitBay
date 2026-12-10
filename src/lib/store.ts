import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Listing, TransactionType } from "./client";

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
};

type Store = {
  users: Account[];
  transactions: Transaction[];
  messages?: Message[];
  interests?: Interest[];
  listings?: Listing[];
};

const dataDirectory = path.join(process.cwd(), ".data");
const dataFile = path.join(dataDirectory, "store.json");
let writeQueue: Promise<void> = Promise.resolve();

async function loadStore(): Promise<Store> {
  try {
    return JSON.parse(await readFile(dataFile, "utf8")) as Store;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { users: [], transactions: [] };
    }
    throw error;
  }
}

export async function readStore() {
  await writeQueue;
  return loadStore();
}

export function updateStore<T>(update: (store: Store) => T): Promise<T> {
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

export function publicAccount(account: Account) {
  const safeAccount = { ...account, role: "client" as const };
  delete (safeAccount as Partial<Account>).passwordHash;
  delete (safeAccount as Partial<Account>).securityAnswerHash;
  delete (safeAccount as Partial<Account>).walletNonce;
  return safeAccount;
}
