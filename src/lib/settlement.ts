import { randomUUID } from "node:crypto";
import { money, termDays, type SettlementRun } from "./client";
import type { Account, Store, Transaction } from "./store";

const round = (amount: number) => Math.round(amount * 100) / 100;
const today = (now: Date) => now.toISOString().slice(0, 10);
const productName = (detail?: string) => (detail ?? "").replace(/^\w+: /, "");

/** Day the investment started counting: approval date, or request date on older records. */
const startDay = (investment: Transaction) =>
  (investment.reviewedAt ?? investment.date).slice(0, 10);

function addDays(day: string, days: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The day a fixed-term investment ends, or undefined for open-ended ones. */
export function maturityDay(investment: Transaction) {
  const days = termDays(investment.detail);
  return days ? addDays(startDay(investment), days) : undefined;
}

function notify(account: Account, title: string, text: string, now: Date) {
  account.notifications = [
    { id: randomUUID(), date: now.toISOString(), title, text },
    ...(account.notifications ?? []),
  ].slice(0, 50);
}

/**
 * The settlement job, run daily by the Vercel cron and on demand by the admin.
 *
 * 1. Applies each result the admin recorded (ReturnEntry) that hasn't been
 *    applied yet, to every approved investment in that product that was
 *    running on the period's last day:
 *    - a profit is paid into the client's balance;
 *    - a loss lowers the investment's value (what is returned at the end),
 *      or, if the investment has already ended, comes off the balance.
 * 2. Ends fixed-term plans whose term is over and returns their value to the
 *    balance.
 * Every change is recorded as a transaction and the client is notified.
 * It never makes up figures: with no recorded results it only ends terms.
 */
export function runSettlement(store: Store, by: SettlementRun["by"], now = new Date()) {
  const run: SettlementRun = {
    at: now.toISOString(),
    by,
    returnsApplied: 0,
    profit: 0,
    loss: 0,
    matured: 0,
    maturedTotal: 0,
  };
  const day = today(now);
  const accounts = new Map(store.users.map((user) => [user.id, user]));
  const record = (entry: Omit<Transaction, "id" | "status" | "date">) =>
    store.transactions.push({ id: randomUUID(), status: "approved", date: day, ...entry });

  for (const entry of store.returns ?? []) {
    if (entry.appliedAt || entry.periodEnd > day) continue;
    let clients = 0;
    let total = 0;
    const holders = store.transactions.filter(
      (t) =>
        t.type === "investment" &&
        t.status === "approved" &&
        t.detail === entry.product &&
        startDay(t) <= entry.periodEnd &&
        (!t.settledAt || t.settledAt.slice(0, 10) >= entry.periodEnd),
    );
    for (const investment of holders) {
      const account = accounts.get(investment.userId);
      if (!account) continue;
      const value = investment.value ?? investment.amount;
      const name = productName(investment.detail);
      const rateText = `${entry.rate > 0 ? "+" : ""}${entry.rate}%`;
      if (entry.rate > 0) {
        const profit = round((value * entry.rate) / 100);
        if (profit <= 0) continue;
        account.balance = round(account.balance + profit);
        record({ userId: account.id, type: "profit", amount: profit, method: name, detail: entry.note, ref: investment.id });
        notify(
          account,
          `Profit on ${name}`,
          `Your ${name} investment returned ${rateText} for the period ending ${entry.periodEnd}. ${money(profit)} has been added to your balance.`,
          now,
        );
        run.profit = round(run.profit + profit);
        total = round(total + profit);
      } else if (entry.rate < 0) {
        let loss = round((value * -entry.rate) / 100);
        if (investment.settledAt) {
          loss = Math.min(loss, account.balance);
          account.balance = round(account.balance - loss);
        } else {
          loss = Math.min(loss, value);
          investment.value = round(value - loss);
        }
        if (loss <= 0) continue;
        record({ userId: account.id, type: "loss", amount: loss, method: name, detail: entry.note, ref: investment.id });
        notify(
          account,
          `Loss on ${name}`,
          `Your ${name} investment returned ${rateText} for the period ending ${entry.periodEnd}. ${money(loss)} was ${
            investment.settledAt ? "deducted from your balance" : "deducted from the investment's value"
          }.`,
          now,
        );
        run.loss = round(run.loss + loss);
        total = round(total - loss);
      }
      clients += 1;
    }
    entry.appliedAt = now.toISOString();
    entry.clients = clients;
    entry.total = total;
    run.returnsApplied += 1;
  }

  for (const investment of store.transactions) {
    if (investment.type !== "investment" || investment.status !== "approved" || investment.settledAt) continue;
    const end = maturityDay(investment);
    if (!end || end > day) continue;
    const account = accounts.get(investment.userId);
    if (!account) continue;
    const value = investment.value ?? investment.amount;
    const name = productName(investment.detail);
    account.balance = round(account.balance + value);
    investment.settledAt = now.toISOString();
    record({ userId: account.id, type: "maturity", amount: value, method: name, detail: `Term ended ${end}`, ref: investment.id });
    notify(
      account,
      `${name} plan completed`,
      `Your ${name} plan reached the end of its term on ${end}. ${money(value)} has been returned to your balance.`,
      now,
    );
    run.matured += 1;
    run.maturedTotal = round(run.maturedTotal + value);
  }

  store.lastSettlement = run;
  return run;
}
