import { NextResponse } from "next/server";
import { getSession, hashPassword, setSession } from "@/lib/auth";
import { publicAccount, updateStore } from "@/lib/store";
import { securityQuestions } from "@/lib/client";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const username = text(input.username);
  const name = text(input.name);
  const email = text(input.email).toLowerCase();
  const phone = text(input.phone);
  const country = text(input.country);
  const password = typeof input.password === "string" ? input.password : "";
  const confirmPassword =
    typeof input.confirmPassword === "string" ? input.confirmPassword : "";
  const referralId = text(input.referralId).slice(0, 40);
  const securityQuestion = text(input.securityQuestion);
  const securityAnswer = text(input.securityAnswer).toLowerCase();

  if (
    ![username, name, email, phone, country, password, securityAnswer].every(
      Boolean,
    ) ||
    !securityQuestions.includes(securityQuestion)
  ) {
    return NextResponse.json(
      { error: "Please complete all required fields." },
      { status: 400 },
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters." },
      { status: 400 },
    );
  }
  if (password !== confirmPassword) {
    return NextResponse.json(
      { error: "Passwords do not match." },
      { status: 400 },
    );
  }
  if (email === process.env.ADMIN_EMAIL?.trim().toLowerCase()) {
    return NextResponse.json(
      { error: "That email address is not available." },
      { status: 409 },
    );
  }

  const passwordHash = await hashPassword(password);
  const securityAnswerHash = await hashPassword(securityAnswer);
  const result = await updateStore((store) => {
    if (store.users.some((user) => user.email === email)) {
      return { error: "That email address is already registered." as const };
    }
    if (
      store.users.some(
        (user) => user.username.toLowerCase() === username.toLowerCase(),
      )
    ) {
      return { error: "That username is already taken." as const };
    }
    const account = {
      id: crypto.randomUUID(),
      username,
      name,
      email,
      phone,
      country,
      passwordHash,
      balance: 0,
      createdAt: new Date().toISOString(),
      referralId: referralId || undefined,
      securityQuestion,
      securityAnswerHash,
    };
    store.users.push(account);
    return { account };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }
  const response = NextResponse.json({
    user: publicAccount(result.account),
    transactions: [],
  });
  setSession(response, result.account.id, "client");
  return response;
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function GET() {
  const session = await getSession();
  if (session) {
    return NextResponse.json(
      { error: "Sign out before creating another account." },
      { status: 409 },
    );
  }
  return NextResponse.json({ ok: true });
}
