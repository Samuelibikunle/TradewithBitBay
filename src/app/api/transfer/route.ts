import { NextResponse } from "next/server";
import { getSession, verifyPassword } from "@/lib/auth";
import { publicAccount, readStore, updateStore } from "@/lib/store";

export const runtime = "nodejs";

const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });

/** Moves balance from the signed-in client to another client, immediately. */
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
  const recipientKey = String(input.recipient ?? "").trim().toLowerCase();
  const amount = Math.round(Number(input.amount) * 100) / 100;
  const password = typeof input.password === "string" ? input.password : "";
  if (!recipientKey) return fail("Enter the recipient's email or username.");
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
    return fail("Enter a valid amount.");
  }

  const sender = (await readStore()).users.find((user) => user.id === session.id && !user.suspended);
  if (!sender) return fail("Account not found.", 404);
  if (!password || !(await verifyPassword(password, sender.passwordHash))) {
    return fail("Your password is incorrect.", 403);
  }

  const result = await updateStore((store) => {
    const from = store.users.find((user) => user.id === session.id && !user.suspended);
    const to = store.users.find(
      (user) =>
        user.email === recipientKey || user.username.toLowerCase() === recipientKey,
    );
    if (!from) return { error: "Account not found." };
    if (!to) return { error: "No account matches that email or username." };
    if (to.id === from.id) return { error: "You can't transfer to yourself." };
    const reserved = store.transactions
      .filter(
        (t) =>
          t.userId === from.id &&
          t.status === "pending" &&
          (t.type === "withdrawal" || t.type === "investment"),
      )
      .reduce((sum, t) => sum + t.amount, 0);
    if (amount > from.balance - reserved) {
      return { error: "The amount exceeds your available balance." };
    }
    from.balance = Math.round((from.balance - amount) * 100) / 100;
    to.balance = Math.round((to.balance + amount) * 100) / 100;
    const date = new Date().toISOString().slice(0, 10);
    const base = { amount, status: "approved" as const, date, method: "Internal" };
    store.transactions.push(
      { ...base, id: crypto.randomUUID(), userId: from.id, type: "transfer_out", detail: `To ${to.username}` },
      { ...base, id: crypto.randomUUID(), userId: to.id, type: "transfer_in", detail: `From ${from.username}` },
    );
    return {
      user: publicAccount(from),
      transactions: store.transactions
        .filter((t) => t.userId === from.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
      recipient: to.username,
    };
  });
  if ("error" in result) return fail(String(result.error), 409);
  return NextResponse.json(result);
}
