import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readStore, updateStore, type Transaction } from "@/lib/store";
import { investmentTargets, listingLabel, paymentMethods } from "@/lib/client";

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
    method = rail.symbol;
    if (type === "deposit" && !process.env[`DEPOSIT_ADDRESS_${rail.symbol}`]?.trim()) {
      return fail(`${rail.name} deposits aren't available yet.`);
    }
    if (type === "deposit" && amount < rail.min) {
      return fail(`The minimum deposit is $${rail.min}.`);
    }
    if (type === "withdrawal") {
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
