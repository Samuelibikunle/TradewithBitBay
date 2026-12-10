import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { parseListing } from "@/lib/listings";
import { readStore, updateStore } from "@/lib/store";

export const runtime = "nodejs";

async function admin() {
  const session = await getSession();
  return session?.role === "admin";
}

/** Every listing, including hidden ones. */
export async function GET() {
  if (!(await admin())) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }
  const store = await readStore();
  return NextResponse.json({ listings: store.listings ?? [] });
}

/** Create a listing. */
export async function POST(request: Request) {
  if (!(await admin())) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }
  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const fields = parseListing(input);
  if ("error" in fields) return NextResponse.json(fields, { status: 400 });
  const listings = await updateStore((store) => {
    store.listings ??= [];
    store.listings.push({
      ...fields,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    });
    return store.listings;
  });
  return NextResponse.json({ listings });
}
