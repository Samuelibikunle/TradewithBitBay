"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "../Icon";
import styles from "./site.module.css";

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  return (
    <>
      {open && (
        <div className={styles.chatPanel} role="dialog" aria-label="Chat">
          <header>
            <strong>Chat</strong>
            <button onClick={() => setOpen(false)} aria-label="Close chat">
              <Icon name="close" size={18} />
            </button>
          </header>
          <p>
            Live chat is coming soon. In the meantime, please use our{" "}
            <Link href="/contact" onClick={() => setOpen(false)}>
              contact form
            </Link>{" "}
            and we&apos;ll get back to you.
          </p>
        </div>
      )}
      <button
        className={styles.chatButton}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <Icon name="chatSquare" size={20} /> Chat
      </button>
    </>
  );
}
