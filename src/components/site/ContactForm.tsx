"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Field, Feedback } from "../Portal";
import styles from "./site.module.css";
import auth from "./auth.module.css";

export function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          data.error ??
            "Something went wrong on our side. Please try again in a moment.",
        );
      }
      form.reset();
      setNotice("Thanks — your message has been sent. We'll reply by email.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to send your message.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={`${styles.card} ${auth.formCard}`} onSubmit={submit}>
      <h2 className={auth.formTitle}>Send us a message</h2>
      <Feedback error={error} notice={notice} />
      <div className={auth.formGrid}>
        <Field label="Your name *">
          <input name="name" autoComplete="name" placeholder="John Doe" required />
        </Field>
        <Field label="Email address *">
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@email.com"
            required
          />
        </Field>
      </div>
      <Field label="Subject">
        <input name="subject" placeholder="How can we help?" />
      </Field>
      <Field label="Message *">
        <textarea name="message" rows={6} required />
      </Field>
      <button className={`${styles.gradientButton} ${auth.submit}`} disabled={busy}>
        {busy ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
