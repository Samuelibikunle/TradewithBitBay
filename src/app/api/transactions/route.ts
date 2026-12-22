import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readStore, updateStore, type Transaction } from "@/lib/store";
import {
  BANK_METHOD,
  investmentTargets,
  listingLabel,
  paymentMethods,
} from "@/lib/client";
import { depositAvailable } from "@/lib/deposits";

export const runtime = "nodejs";

const requestTypes = ["deposit", "withdrawal", "investment"] as const;
type RequestType = (typeof requestTypes)[number];

const ownTransactions = (transactions: Transaction[], userId: string) =>
  transactions
    .filter((transaction) => transaction.userId === userId)
    .sort((a, b) => b.date.localeCompare(a.date));

const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "client") {
    return fail("Sign in to continue.", 401);
  }

  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return fail("Invalid request.");
  }
  const amount = Math.round(Number(input.amount) * 100) / 100;
  const type = String(input.type) as RequestType;
  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > 1_000_000 ||
    !requestTypes.includes(type)
  ) {
    return fail("Enter a valid transaction type and amount.");
  }

  let method: string | undefined;
  let detail: string | undefined;
  let ref: string | undefined;

  if (type === "deposit" || type === "withdrawal") {
    const rail = paymentMethods.find((item) => item.symbol === input.method);
    if (!rail) return fail("Choose a payment method.");
    method = rail.symbol === BANK_METHOD ? rail.name : rail.symbol;
    if (type === "deposit" && !depositAvailable(rail.symbol)) {
      return fail(`${rail.name} deposits aren't available yet.`);
    }
    if (type === "deposit" && amount < rail.min) {
      return fail(`The minimum deposit is $${rail.min}.`);
    }
    if (type === "deposit" && rail.symbol === BANK_METHOD) {
      // Lets the team match the incoming transfer to this request.
      const sender =
        typeof input.detail === "string" ? input.detail.trim().replace(/\s+/g, " ") : "";
      if (sender.length < 2 || sender.length > 80) {
        return fail("Enter the name on the bank account you paid from.");
      }
      detail = `From ${sender}`;
    }
    if (type === "withdrawal" && rail.symbol === BANK_METHOD) {
      const text = (key: string) =>
        typeof input[key] === "string" ? (input[key] as string).trim().replace(/\s+/g, " ") : "";
      const bankName = text("bankName");
      const accountName = text("accountName");
      const accountNumber = text("accountNumber").replace(/[\s-]/g, "");
      const routing = text("routing");
      if (bankName.length < 2 || bankName.length > 80) {
        return fail("Enter the name of your bank.");
      }
      if (accountName.length < 2 || accountName.length > 80) {
        return fail("Enter the name on the bank account.");
      }
      if (!/^[A-Za-z0-9]{4,34}$/.test(accountNumber)) {
        return fail("Enter a valid account number or IBAN.");
      }
      if (routing.length > 40) {
        return fail("The SWIFT / routing code is too long.");
      }
      detail = [bankName, accountName, `Acct ${accountNumber}`, routing && `Code ${routing}`]
        .filter(Boolean)
        .join(" · ");
    } else if (type === "withdrawal") {
      detail = typeof input.detail === "string" ? input.detail.trim() : "";
      if (!/^[A-Za-z0-9]{20,120}$/.test(detail)) {
        return fail("Enter the wallet address to receive your withdrawal.");
      }
    }
  } else if (input.ref) {
    // Copy-trading / bot allocation against an admin-managed listing.
    const listing = (await readStore()).listings?.find(
      (item) => item.id === input.ref && item.active,
    );
    if (!listing) return fail("This trader or bot is no longer available.");
    if (amount < listing.min || amount > listing.max) {
      return fail(
        `Amounts for ${listing.name} must be between $${listing.min.toLocaleString()} and $${listing.max.toLocaleString()}.`,
      );
    }
    detail = listingLabel(listing);
    ref = listing.id;
    method = "Account balance";
  } else {
    detail = String(input.detail ?? "");
    const target = investmentTargets().get(detail);
    if (!target) return fail("Choose something to invest in.");
    if (amount < target.min || amount > target.max) {
      return fail(
        `Amounts for ${detail.replace(/^\w+: /, "")} must be between $${target.min.toLocaleString()} and $${target.max.toLocaleString()}.`,
      );
    }
    method = "Account balance";
  }

  const result = await updateStore((store) => {
    const account = store.users.find((user) => user.id === session.id && !user.suspended);
    if (!account) return { error: "Account not found." };
    if (type !== "deposit") {
      // Pending debits count against the balance so it can't be spent twice.
      const reserved = store.transactions
        .filter(
          (t) =>
            t.userId === account.id &&
            t.status === "pending" &&
            (t.type === "withdrawal" || t.type === "investment"),
        )
        .reduce((sum, t) => sum + t.amount, 0);
      if (amount > account.balance - reserved) {
        return { error: "The amount exceeds your available balance." };
      }
    }
    store.transactions.push({
      id: crypto.randomUUID(),
      userId: account.id,
      type,
      amount,
      status: "pending",
      date: new Date().toISOString().slice(0, 10),
      method,
      ref,
      detail,
    });
    return { transactions: ownTransactions(store.transactions, account.id) };
  });
  if ("error" in result) return fail(String(result.error), 409);
  return NextResponse.json(result);
}

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "client") {
    return fail("Sign in to continue.", 401);
  }
  const store = await readStore();
  return NextResponse.json({
    transactions: ownTransactions(store.transactions, session.id),
  });
}
