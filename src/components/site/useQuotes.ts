"use client";

import { useEffect, useState } from "react";
import type { Quote } from "@/lib/client";

/** Polls /api/markets every minute. Returns null until the first response. */
export function useQuotes() {
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/markets");
        const data = await response.json();
        if (active) setQuotes(data.quotes ?? []);
      } catch {
        if (active) setQuotes((current) => current ?? []);
      }
    }
    void load();
    const timer = setInterval(load, 60_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  return quotes;
}

export const formatPrice = (price: number) =>
  `$${price.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: price < 10 ? 4 : 2,
  })}`;
