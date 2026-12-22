import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { paymentMethods } from "@/lib/client";
import { depositInfo } from "@/lib/deposits";

export const runtime = "nodejs";

/**
 * Deposit rails plus where to send each one (wallet address or bank
 * account), configured in .env.local — see src/lib/deposits.ts.
 */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }
  return NextResponse.json({
    methods: paymentMethods.map((method) => ({
      ...method,
      ...depositInfo(method.symbol),
    })),
  });
}
