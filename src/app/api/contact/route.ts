import { NextResponse } from "next/server";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const field = (key: string, max: number) =>
    typeof input[key] === "string" ? (input[key] as string).trim().slice(0, max) : "";
  const name = field("name", 100);
  const email = field("email", 200).toLowerCase();
  const subject = field("subject", 150);
  const message = field("message", 4000);

  if (!name || !email || !message) {
    return NextResponse.json(
      { error: "Please enter your name, email address and message." },
      { status: 400 },
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }

  await updateStore((store) => {
    store.messages ??= [];
    store.messages.push({
      id: crypto.randomUUID(),
      name,
      email,
      subject: subject || "General enquiry",
      message,
      date: new Date().toISOString(),
    });
    // Keep the local store bounded.
    if (store.messages.length > 500) store.messages.splice(0, store.messages.length - 500);
  });
  return NextResponse.json({ ok: true });
}
