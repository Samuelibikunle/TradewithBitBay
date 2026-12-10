import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { paymentMethods } from "@/lib/client";

export const runtime = "nodejs";

/**
 * Deposit rails plus the company's receiving wallet address for each,
 * configured in .env.local as DEPOSIT_ADDRESS_USDT, DEPOSIT_ADDRESS_BTC, ...
 */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }
  return NextResponse.json({
    methods: paymentMethods.map((method) => ({
      ...method,
      address: process.env[`DEPOSIT_ADDRESS_${method.symbol}`]?.trim() || null,
    })),
  });
}
