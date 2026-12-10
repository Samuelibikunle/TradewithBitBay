"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { countries, securityQuestions } from "@/lib/client";
import { Field, Feedback } from "../Portal";
import site from "./site.module.css";
import styles from "./auth.module.css";

type SignedIn = { name: string; email: string; role: string };

function useAuthSubmit(url: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [signedIn, setSignedIn] = useState<SignedIn | null>(null);

  // Already signed in? Say so, and offer the dashboard or signing out.
  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const data = await (await fetch("/api/session", { cache: "no-store" })).json();
        if (active && data.user) setSignedIn(data.user);
      } catch {
        /* treat as signed out */
      }
    }
    void check();
    return () => {
      active = false;
    };
  }, []);

  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", cache: "no-store" });
    } finally {
      setSignedIn(null);
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          Object.fromEntries(new FormData(event.currentTarget).entries()),
        ),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          data.error ??
            "Something went wrong on our side. Please try again in a moment.",
        );
      }
      router.push("/dashboard");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to continue.");
      setBusy(false);
    }
  }

  return { busy, error, submit, signedIn, signOut };
}

function SignedInNotice({
  user,
  busy,
  onSignOut,
}: {
  user: SignedIn;
  busy: boolean;
  onSignOut: () => void;
}) {
  return (
    <div className={styles.form}>
      <h2 className={styles.formTitle}>You&apos;re already signed in</h2>
      <p className={styles.subtitle}>
        Signed in as <strong>{user.name}</strong>
        {user.email ? ` (${user.email})` : ""}
        {user.role === "admin" ? " · Administrator" : ""}
      </p>
      <Link href="/dashboard" className={`${site.gradientButton} ${styles.submit}`}>
        Go to dashboard
      </Link>
      <button
        type="button"
        className={`${site.ghostButton} ${styles.submit}`}
        onClick={onSignOut}
        disabled={busy}
      >
        {busy ? "Signing out…" : "Sign out and use another account"}
      </button>
    </div>
  );
}

export function LoginForm() {
  const { busy, error, submit, signedIn, signOut } = useAuthSubmit("/api/auth/login");
  if (signedIn) return <SignedInNotice user={signedIn} busy={busy} onSignOut={signOut} />;
  return (
    <form className={styles.form} onSubmit={submit}>
      <h2 className={styles.formTitle}>Welcome back</h2>
      <p className={styles.subtitle}>Sign in to your account</p>
      <Feedback error={error} notice="" />
      <Field label="Email address *">
        <input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@email.com"
          required
        />
      </Field>
      <Field label="Password *">
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
        />
      </Field>
      <button className={`${site.gradientButton} ${styles.submit}`} disabled={busy}>
        {busy ? "Signing in…" : "Sign In"}
      </button>
      <p className={styles.switch}>
        New here? <Link href="/register">Create an account</Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const { busy, error, submit, signedIn, signOut } = useAuthSubmit("/api/auth/register");
  const referral = useRef<HTMLInputElement>(null);
  // Pre-fill the referral ID from links like /register?ref=username.
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    if (ref && referral.current && !referral.current.value) {
      referral.current.value = ref.slice(0, 40);
    }
  }, [signedIn]);
  if (signedIn) return <SignedInNotice user={signedIn} busy={busy} onSignOut={signOut} />;
  return (
    <form className={styles.form} onSubmit={submit}>
      <h2 className={styles.formTitle}>Create an account</h2>
      <p className={styles.subtitle}>It only takes a minute</p>
      <Feedback error={error} notice="" />
      <div className={styles.formGrid}>
        <Field label="Username *">
          <input name="username" autoComplete="username" placeholder="johndoe" required />
        </Field>
        <Field label="Full name *">
          <input name="name" autoComplete="name" placeholder="John Doe" required />
        </Field>
      </div>
      <Field label="Email address *">
        <input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@email.com"
          required
        />
      </Field>
      <Field label="Phone number *">
        <input type="tel" name="phone" autoComplete="tel" placeholder="+234 ..." required />
      </Field>
      <div className={styles.formGrid}>
        <Field label="Password *">
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </Field>
        <Field label="Confirm password *">
          <input
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </Field>
      </div>
      <div className={styles.formGrid}>
        <Field label="Country *">
          <select name="country" defaultValue="Nigeria" required>
            {countries.map((country) => (
              <option key={country}>{country}</option>
            ))}
          </select>
        </Field>
        <Field label="Referral ID">
          <input ref={referral} name="referralId" placeholder="Optional" />
        </Field>
      </div>
      <Field label="Security question *">
        <select name="securityQuestion" defaultValue={securityQuestions[0]} required>
          {securityQuestions.map((question) => (
            <option key={question}>{question}</option>
          ))}
        </select>
      </Field>
      <Field label="Security answer *">
        <input name="securityAnswer" autoComplete="off" required />
      </Field>
      <button className={`${site.gradientButton} ${styles.submit}`} disabled={busy}>
        {busy ? "Creating account…" : "Create Account"}
      </button>
      <p className={styles.switch}>
        Have an account? <Link href="/login">Sign in</Link>
      </p>
    </form>
  );
}
