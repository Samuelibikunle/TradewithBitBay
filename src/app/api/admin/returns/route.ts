import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { returnsOverview } from "@/lib/returnsOverview";
import { readStore, updateStore } from "@/lib/store";

export const runtime = "nodejs";

async function admin() {
  const session = await getSession();
  return session?.role === "admin";
}

export async function GET() {
  if (!(await admin())) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }
  return NextResponse.json(returnsOverview(await readStore()), {
    headers: { "Cache-Control": "no-store" },
  });
}

/** Record a product's actual result for a period. */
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
  const product = typeof input.product === "string" ? input.product.trim() : "";
  const rate = Math.round(Number(input.rate) * 100) / 100;
  const periodEnd = typeof input.periodEnd === "string" ? input.periodEnd : "";
  const note = typeof input.note === "string" ? input.note.trim().slice(0, 200) : "";
  if (!/^\w+: .+/.test(product)) {
    return NextResponse.json({ error: "Choose the investment this result is for." }, { status: 400 });
  }
  if (!Number.isFinite(rate) || rate === 0 || rate < -100 || rate > 100) {
    return NextResponse.json({ error: "Enter the result as a percentage between -100 and 100." }, { status: 400 });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(periodEnd) || Number.isNaN(Date.parse(periodEnd))) {
    return NextResponse.json({ error: "Enter the last day of the period." }, { status: 400 });
  }
  if (!note) {
    return NextResponse.json(
      { error: "Add the source of this figure (statement, broker report…)." },
      { status: 400 },
    );
  }
  await updateStore((store) => {
    store.returns = [
      ...(store.returns ?? []),
      { id: randomUUID(), product, rate, periodEnd, note, createdAt: new Date().toISOString() },
    ];
  });
  return NextResponse.json(returnsOverview(await readStore()));
}
