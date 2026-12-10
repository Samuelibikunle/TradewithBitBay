"use client";

import { coins } from "@/lib/client";
import { formatPrice, useQuotes } from "./useQuotes";
import styles from "./site.module.css";

const change = (value: number) =>
  `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;

export function Ticker() {
  const quotes = useQuotes();
  if (!quotes?.length) {
    return (
      <div className={styles.ticker}>
        <span className={styles.tickerItem}>
          {quotes === null ? "Loading market prices…" : "Market prices are temporarily unavailable."}
        </span>
      </div>
    );
  }
  const items = [...quotes, ...quotes, ...quotes];
  return (
    <div className={styles.ticker} aria-label="Cryptocurrency prices">
      <div className={styles.tickerTrack}>
        {[0, 1].map((copy) => (
          <div key={copy} aria-hidden={copy === 1}>
            {items.map((q, index) => (
              <span key={`${q.symbol}-${index}`} className={styles.tickerItem}>
                {q.symbol}
                <strong>{formatPrice(q.price)}</strong>
                <span className={q.change >= 0 ? styles.up : styles.down}>
                  {change(q.change)}
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function MarketSnapshot() {
  const quotes = useQuotes();
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <h2 className={styles.sectionTitle}>Live market snapshot</h2>
        <p className={styles.sectionSub}>
          Prices from CoinGecko, refreshed every minute.
        </p>
        <div className={styles.grid4}>
          {coins.slice(0, 4).map((coin) => {
            const quote = quotes?.find((q) => q.symbol === coin.symbol);
            const up = (quote?.change ?? 0) >= 0;
            return (
              <div key={coin.symbol} className={`${styles.card} ${styles.marketCard}`}>
                <div className={styles.marketTop}>
                  <span className={styles.coin} style={{ background: coin.color }}>
                    {coin.symbol[0]}
                  </span>
                  <div>
                    <strong>{coin.symbol}</strong>
                    <span>{coin.name}</span>
                  </div>
                  {quote && (
                    <span
                      className={`${styles.sampleTag} ${up ? styles.sampleUp : styles.sampleDown}`}
                    >
                      Live
                    </span>
                  )}
                </div>
                <p className={styles.price}>
                  {quote ? formatPrice(quote.price) : quotes === null ? "…" : "—"}
                </p>
                <span className={`${styles.change} ${up ? styles.up : styles.down}`}>
                  {quote
                    ? `${up ? "▲" : "▼"} ${Math.abs(quote.change).toFixed(2)}% (24h)`
                    : quotes === null
                      ? "Loading…"
                      : "Unavailable"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
