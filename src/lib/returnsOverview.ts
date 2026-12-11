import { investmentTargets, listingLabel } from "./client";
import { maturityDay } from "./settlement";
import type { Store } from "./store";

/** Everything the "Profit & payouts" tab shows. */
export function returnsOverview(store: Store) {
  const running = store.transactions.filter(
    (t) => t.type === "investment" && t.status === "approved" && !t.settledAt,
  );
  const products = new Set<string>(investmentTargets().keys());
  for (const listing of store.listings ?? []) products.add(listingLabel(listing));
  for (const t of running) if (t.detail) products.add(t.detail);
  const names = new Map(store.users.map((u) => [u.id, u.name]));
  return {
    entries: (store.returns ?? []).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    lastRun: store.lastSettlement ?? null,
    cronConfigured: Boolean(process.env.CRON_SECRET),
    products: [...products].map((product) => ({
      product,
      running: running.filter((t) => t.detail === product).length,
      value: running
        .filter((t) => t.detail === product)
        .reduce((sum, t) => sum + (t.value ?? t.amount), 0),
    })),
    upcoming: running
      .map((t) => ({
        id: t.id,
        name: names.get(t.userId) ?? "Account unavailable",
        product: t.detail ?? "",
        value: t.value ?? t.amount,
        ends: maturityDay(t),
      }))
      .filter((t): t is typeof t & { ends: string } => Boolean(t.ends))
      .sort((a, b) => a.ends.localeCompare(b.ends))
      .slice(0, 20),
  };
}

