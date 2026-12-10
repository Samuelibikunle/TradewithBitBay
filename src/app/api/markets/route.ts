import { NextResponse } from "next/server";
import { coins, type Quote } from "@/lib/client";

export const runtime = "nodejs";

const TTL = 60_000;
let cache: { at: number; quotes: Quote[] } | null = null;

/** Current prices from CoinGecko's public API, cached for one minute. */
export async function GET() {
  if (cache && Date.now() - cache.at < TTL) {
    return NextResponse.json({ quotes: cache.quotes, updated: cache.at });
  }
  try {
    const ids = coins.map((coin) => coin.id).join(",");
    const response = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`,
      { cache: "no-store", signal: AbortSignal.timeout(8000) },
    );
    if (!response.ok) throw new Error(`CoinGecko ${response.status}`);
    const data = (await response.json()) as Record<
      string,
      { usd?: number; usd_24h_change?: number }
    >;
    const quotes = coins.flatMap((coin) => {
      const row = data[coin.id];
      return typeof row?.usd === "number"
        ? [{ symbol: coin.symbol, price: row.usd, change: row.usd_24h_change ?? 0 }]
        : [];
    });
    cache = { at: Date.now(), quotes };
    return NextResponse.json({ quotes, updated: cache.at });
  } catch {
    // Serve the last good prices if we have them; otherwise report unavailable.
    if (cache) return NextResponse.json({ quotes: cache.quotes, updated: cache.at });
    return NextResponse.json({ quotes: [], updated: null }, { status: 503 });
  }
}
