import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { adminUserList } from "@/lib/adminUsers";
import { readStore, updateStore } from "@/lib/store";

export const runtime = "nodejs";

/**
 * Admin actions on one account:
 *  { action: "suspend" | "reactivate" }
 *  { action: "adjust", direction: "credit" | "debit", amount, note }
 * Balance adjustments are recorded as approved deposit / withdrawal
 * transactions with method "Admin adjustment", so the client sees them.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }
  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const { id } = await context.params;
  const action = String(input.action);

  if (action === "adjust") {
    const direction = String(input.direction);
    const amount = Math.round(Number(input.amount) * 100) / 100;
    const note = typeof input.note === "string" ? input.note.trim().slice(0, 200) : "";
    if (direction !== "credit" && direction !== "debit") {
      return NextResponse.json({ error: "Choose credit or debit." }, { status: 400 });
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) {
      return NextResponse.json({ error: "Enter a valid amount." }, { status: 400 });
    }
    if (!note) {
      return NextResponse.json(
        { error: "Add a reason for the adjustment." },
        { status: 400 },
      );
    }
    const result = await updateStore((store) => {
      const account = store.users.find((user) => user.id === id);
      if (!account) return { error: "Account not found.", status: 404 };
      if (direction === "debit" && amount > account.balance) {
        return { error: "The debit is larger than the account balance.", status: 409 };
      }
      account.balance =
        Math.round((account.balance + (direction === "credit" ? amount : -amount)) * 100) / 100;
      store.transactions.push({
        id: randomUUID(),
        userId: account.id,
        type: direction === "credit" ? "deposit" : "withdrawal",
        amount,
        status: "approved",
        date: new Date().toISOString().slice(0, 10),
        method: "Admin adjustment",
        detail: note,
      });
      return { ok: true };
    });
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
  } else if (action === "suspend" || action === "reactivate") {
    const result = await updateStore((store) => {
      const account = store.users.find((user) => user.id === id);
      if (!account) return { error: "Account not found." };
      account.suspended = action === "suspend" ? true : undefined;
      return { ok: true };
    });
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }
  } else {
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }

  return NextResponse.json({ users: adminUserList(await readStore()) });
}
