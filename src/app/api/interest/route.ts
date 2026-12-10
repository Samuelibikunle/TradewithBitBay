import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readStore, updateStore } from "@/lib/store";
import { interestCategories } from "@/lib/client";

export const runtime = "nodejs";

/** Which launch lists the signed-in client has joined. */
export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "client") {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }
  const store = await readStore();
  return NextResponse.json({
    joined: (store.interests ?? [])
      .filter((item) => item.userId === session.id)
      .map((item) => `${item.product}:${item.category}`),
  });
}

/** Join the launch list for a copy-trading or bot category. */
export async function POST(request: Request) {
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
  const product = input.product === "bot" ? "bot" : input.product === "copy" ? "copy" : null;
  const category = String(input.category ?? "");
  if (!product || !(interestCategories[product] as readonly string[]).includes(category)) {
    return NextResponse.json({ error: "Unknown category." }, { status: 400 });
  }
  const joined = await updateStore((store) => {
    store.interests ??= [];
    if (
      !store.interests.some(
        (i) => i.userId === session.id && i.product === product && i.category === category,
      )
    ) {
      store.interests.push({
        id: crypto.randomUUID(),
        userId: session.id,
        product,
        category,
        date: new Date().toISOString(),
      });
    }
    return store.interests
      .filter((item) => item.userId === session.id)
      .map((item) => `${item.product}:${item.category}`);
  });
  return NextResponse.json({ joined });
}
