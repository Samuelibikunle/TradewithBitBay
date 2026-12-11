import type { readStore } from "./store";

type StoreData = Awaited<ReturnType<typeof readStore>>;

/** The user list shown on the admin Real Management page (no secrets). */
export function adminUserList(store: StoreData) {
  return store.users
    .map((user) => {
      const own = store.transactions
        .filter((t) => t.userId === user.id)
        .sort((a, b) => b.date.localeCompare(a.date));
      const username = user.username.toLowerCase();
      return {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        phone: user.phone,
        country: user.country,
        balance: user.balance,
        referralId: user.referralId,
        createdAt: user.createdAt,
        suspended: Boolean(user.suspended),
        wallets: user.wallets?.length ?? 0,
        referrals: store.users.filter(
          (other) => other.referralId?.toLowerCase() === username,
        ).length,
        pending: own.filter((t) => t.status === "pending").length,
        transactionCount: own.length,
        transactions: own.slice(0, 10),
      };
    })
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}
