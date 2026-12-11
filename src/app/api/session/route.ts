import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { publicAccount, readStore } from "@/lib/store";

export const runtime = "nodejs";

const noStore = (body: unknown) =>
  NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });

export async function GET() {
  const session = await getSession();
  if (!session) return noStore({ user: null });
  if (session.role === "admin") {
    return noStore({
      user: {
        id: "admin",
        name: process.env.ADMIN_NAME?.trim() || "Platform Admin",
        email: process.env.ADMIN_EMAIL?.trim().toLowerCase() || "",
        username: "",
        country: "",
        role: "admin",
        balance: 0,
      },
    });
  }

  const store = await readStore();
  const account = store.users.find((user) => user.id === session.id && !user.suspended);
  if (!account) return noStore({ user: null });
  const username = account.username.toLowerCase();
  return noStore({
    user: publicAccount(account),
    referrals: store.users.filter(
      (user) => user.referralId?.toLowerCase() === username,
    ).length,
    transactions: store.transactions
      .filter((transaction) => transaction.userId === account.id)
      .sort((a, b) => b.date.localeCompare(a.date)),
  });
}
