import { NextResponse } from "next/server";
import {
  getSession,
  setSession,
  verifyConfiguredAdmin,
  verifyPassword,
} from "@/lib/auth";
import { publicAccount, readStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  if (!email || !password) {
    return NextResponse.json(
      { error: "Enter your email address and password." },
      { status: 400 },
    );
  }

  if (verifyConfiguredAdmin(email, password)) {
    const response = NextResponse.json({
      user: {
        id: "admin",
        name: process.env.ADMIN_NAME?.trim() || "Platform Admin",
        email,
        username: "",
        country: "",
        role: "admin",
        balance: 0,
      },
      transactions: [],
    });
    setSession(response, "admin", "admin");
    return response;
  }

  const store = await readStore();
  const account = store.users.find((user) => user.email === email);
  if (!account || !(await verifyPassword(password, account.passwordHash))) {
    return NextResponse.json(
      { error: "Incorrect email or password." },
      { status: 401 },
    );
  }
  if (account.suspended) {
    return NextResponse.json(
      { error: "This account has been suspended. Please contact support." },
      { status: 403 },
    );
  }
  const response = NextResponse.json({
    user: publicAccount(account),
    transactions: store.transactions
      .filter((transaction) => transaction.userId === account.id)
      .sort((a, b) => b.date.localeCompare(a.date)),
  });
  setSession(response, account.id, "client");
  return response;
}

export async function GET() {
  const session = await getSession();
  if (session) {
    return NextResponse.json(
      { error: "Sign out before logging in again." },
      { status: 409 },
    );
  }
  return NextResponse.json({ ok: true });
}
