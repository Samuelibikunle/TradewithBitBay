import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readStore, updateStore } from "@/lib/store";

export const runtime = "nodejs";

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
  if (!["approved", "rejected"].includes(String(input.status))) {
    return NextResponse.json(
      { error: "Choose an approval decision." },
      { status: 400 },
    );
  }
  const { id } = await context.params;
  const result = await updateStore((store) => {
    const transaction = store.transactions.find((item) => item.id === id);
    if (!transaction) return { error: "Request not found." as const };
    if (transaction.status !== "pending") {
      return { error: "This request has already been reviewed." as const };
    }
    const account = store.users.find((user) => user.id === transaction.userId);
    if (!account) return { error: "Account not found." as const };
    const debit =
      transaction.type === "withdrawal" || transaction.type === "investment";
    if (
      input.status === "approved" &&
      debit &&
      transaction.amount > account.balance
    ) {
      return {
        error: "The account balance is too low to approve this request." as const,
      };
    }
    if (input.status === "approved") {
      account.balance += debit ? -transaction.amount : transaction.amount;
    }
    transaction.status = input.status as "approved" | "rejected";
    if (input.status === "approved") transaction.reviewedAt = new Date().toISOString();
    return { ok: true };
  });

  if ("error" in result) {
    return NextResponse.json(
      { error: result.error },
      { status: result.error === "Request not found." ? 404 : 409 },
    );
  }
  const store = await readStore();
  return NextResponse.json({
    transactions: store.transactions
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((transaction) => ({
        ...transaction,
        name:
          store.users.find((user) => user.id === transaction.userId)?.name ??
          "Account unavailable",
      })),
  });
}
