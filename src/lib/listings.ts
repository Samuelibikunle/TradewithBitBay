import { interestCategories, type Listing } from "./client";

type Fields = Omit<Listing, "id" | "createdAt">;

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

/** Optional number field: blank means "not provided". */
const optionalNumber = (value: unknown) => {
  if (value === undefined || value === null || String(value).trim() === "") return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : NaN;
};

/** Validates an admin-submitted listing. */
export function parseListing(input: Record<string, unknown>): Fields | { error: string } {
  const product = input.product === "bot" ? "bot" : input.product === "copy" ? "copy" : null;
  if (!product) return { error: "Choose copy trading or bot." };
  const category = text(input.category, 40);
  if (!(interestCategories[product] as readonly string[]).includes(category)) {
    return { error: "Choose a valid category." };
  }
  const name = text(input.name, 60);
  const description = text(input.description, 600);
  const frequency = text(input.frequency, 30) || "Daily";
  if (!name || !description) return { error: "Name and description are required." };

  const min = Number(input.min);
  const max = Number(input.max);
  if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max < min || max > 10_000_000) {
    return { error: "Enter a valid minimum and maximum amount." };
  }

  const roi = optionalNumber(input.roi);
  const winRate = optionalNumber(input.winRate);
  const trades = optionalNumber(input.trades);
  if ([roi, winRate, trades].some((n) => Number.isNaN(n))) {
    return { error: "Performance figures must be numbers." };
  }
  if (winRate !== undefined && (winRate < 0 || winRate > 100)) {
    return { error: "Win rate must be between 0 and 100." };
  }
  if (trades !== undefined && (trades < 0 || !Number.isInteger(trades))) {
    return { error: "Trades must be a whole number." };
  }
  const statsSource = text(input.statsSource, 120);
  const statsAsOf = text(input.statsAsOf, 10);
  const hasStats = [roi, winRate, trades].some((n) => n !== undefined);
  if (hasStats && (!statsSource || !/^\d{4}-\d{2}-\d{2}$/.test(statsAsOf))) {
    return {
      error:
        "Performance figures need a source (where they can be checked) and the date they were last verified.",
    };
  }

  return {
    product,
    category,
    name,
    description,
    min,
    max,
    frequency,
    roi,
    winRate,
    trades,
    statsSource: hasStats ? statsSource : undefined,
    statsAsOf: hasStats ? statsAsOf : undefined,
    active: input.active !== false && input.active !== "false",
  };
}
