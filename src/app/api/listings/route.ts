import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readStore } from "@/lib/store";

export const runtime = "nodejs";

/** Active copy-trading and bot listings, for signed-in users. */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }
  const store = await readStore();
  return NextResponse.json({
    listings: (store.listings ?? []).filter((listing) => listing.active),
  });
}
