import { NextResponse } from "next/server";
import { getSession, hashPassword, verifyPassword } from "@/lib/auth";
import { publicAccount, readStore, updateStore } from "@/lib/store";

export const runtime = "nodejs";

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "client") {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }

  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Password change
  if (input.action === "password") {
    const currentPassword = str(input.currentPassword, false);
    const newPassword = str(input.newPassword, false);
    const confirmPassword = str(input.confirmPassword, false);
    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters." },
        { status: 400 },
      );
    }
    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: "New passwords do not match." },
        { status: 400 },
      );
    }
    const store = await readStore();
    const existing = store.users.find((user) => user.id === session.id && !user.suspended);
    if (!existing) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }
    if (!(await verifyPassword(currentPassword, existing.passwordHash))) {
      return NextResponse.json(
        { error: "Your current password is incorrect." },
        { status: 400 },
      );
    }
    const passwordHash = await hashPassword(newPassword);
    await updateStore((data) => {
      const account = data.users.find((user) => user.id === session.id && !user.suspended);
      if (account) account.passwordHash = passwordHash;
    });
    return NextResponse.json({ ok: true });
  }

  // Profile update
  const name = str(input.name);
  const phone = str(input.phone);
  const country = str(input.country);
  if (!name || !phone || !country) {
    return NextResponse.json(
      { error: "Name, phone number and country are required." },
      { status: 400 },
    );
  }
  const result = await updateStore((data) => {
    const account = data.users.find((user) => user.id === session.id && !user.suspended);
    if (!account) return null;
    account.name = name.slice(0, 100);
    account.phone = phone.slice(0, 40);
    account.country = country.slice(0, 60);
    return publicAccount(account);
  });
  if (!result) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }
  return NextResponse.json({ user: result });
}

function str(value: unknown, trim = true) {
  if (typeof value !== "string") return "";
  return trim ? value.trim() : value;
}
