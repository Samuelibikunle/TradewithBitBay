"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "../useTheme";
import styles from "./views.module.css";

/**
 * Embeds one of TradingView's free widgets
 * (https://www.tradingview.com/widget-docs/). `widget` is the script name,
 * e.g. "ticker-tape", "advanced-chart", "mini-symbol-overview", "screener".
 */
export function TradingView({
  widget,
  config,
  height,
  credit = true,
}: {
  widget: string;
  config: Record<string, unknown>;
  height: number | string;
  credit?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const settings = JSON.stringify({
    locale: "en",
    isTransparent: true,
    colorTheme: theme,
    theme,
    ...config,
  });

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    element.innerHTML =
      '<div class="tradingview-widget-container__widget" style="height:100%;width:100%"></div>';
    const script = document.createElement("script");
    script.src = `https://s3.tradingview.com/external-embedding/embed-widget-${widget}.js`;
    script.async = true;
    script.type = "text/javascript";
    script.text = settings;
    element.appendChild(script);
    return () => {
      element.innerHTML = "";
    };
  }, [widget, settings]);

  return (
    <div className={styles.tvWrap}>
      {/* The widget script overwrites the container's size, so the
          fixed height lives on this wrapper instead. */}
      <div className={styles.tvBox} style={{ height }}>
        <div ref={host} className="tradingview-widget-container" />
      </div>
      {credit && (
        <a
          className={styles.tvCredit}
          href="https://www.tradingview.com/"
          target="_blank"
          rel="noopener nofollow"
        >
          Market data by TradingView
        </a>
      )}
    </div>
  );
}
