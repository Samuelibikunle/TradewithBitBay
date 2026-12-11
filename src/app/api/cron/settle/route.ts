import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { runSettlement } from "@/lib/settlement";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";

/** Vercel Cron sends "Authorization: Bearer <CRON_SECRET>". */
function fromCron(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function settle(by: "cron" | "admin") {
  const run = await updateStore((store) => runSettlement(store, by));
  return NextResponse.json({ run }, { headers: { "Cache-Control": "no-store" } });
}

/** Daily cron (see vercel.json). */
export async function GET(request: Request) {
  if (!fromCron(request)) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }
  return settle("cron");
}

/** "Run now" from the admin Real Management page. */
export async function POST() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }
  return settle("admin");
}
