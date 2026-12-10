import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readStore } from "@/lib/store";

export const runtime = "nodejs";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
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
