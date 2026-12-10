"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Portal } from "@/components/Portal";
import type { Transaction, User } from "@/lib/client";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [referrals, setReferrals] = useState(0);

  const clearFeedback = useCallback(() => {
    setError("");
    setNotice("");
  }, []);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/session", { cache: "no-store" });
    if (!response.ok) return null;
    const data = await response.json();
    if (!data.user) return null;
    setUser(data.user);
    setReferrals(data.referrals ?? 0);
    if (data.user.role === "client") {
      setTransactions(data.transactions ?? []);
    } else {
      const admin = await fetch("/api/admin/transactions");
      if (admin.ok) setTransactions((await admin.json()).transactions);
    }
    return data.user as User;
  }, []);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      let restored: User | null = null;
      try {
        restored = await refresh();
      } catch {
        /* treat as signed out */
      }
      if (active && !restored) router.replace("/login");
    }
    void restoreSession();
    return () => {
      active = false;
    };
  }, [refresh, router]);

  async function call(url: string, method: string, body: unknown, fallback: string) {
    setBusy(true);
    clearFeedback();
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? fallback);
      return data;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : fallback);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function requestTransaction(type: Transaction["type"], form: FormData) {
    const data = await call(
      "/api/transactions",
      "POST",
      { ...Object.fromEntries(form.entries()), type },
      "Unable to send request.",
    );
    if (!data) return false;
    setTransactions(data.transactions);
    setNotice("Your request has been submitted for review.");
    return true;
  }

  async function transfer(form: FormData) {
    const data = await call(
      "/api/transfer",
      "POST",
      Object.fromEntries(form.entries()),
      "Unable to complete the transfer.",
    );
    if (!data) return false;
    setUser(data.user);
    setTransactions(data.transactions);
    setNotice(`Transfer to ${data.recipient} completed.`);
    return true;
  }

  async function reviewTransaction(id: string, status: "approved" | "rejected") {
    const data = await call(
      `/api/admin/transactions/${id}`,
      "PATCH",
      { status },
      "Unable to update this request.",
    );
    if (!data) return;
    setTransactions(data.transactions);
    setNotice(`Request ${status}.`);
  }

  async function saveProfile(form: FormData) {
    const data = await call(
      "/api/account",
      "PATCH",
      Object.fromEntries(form.entries()),
      "Unable to save your profile.",
    );
    if (!data) return false;
    setUser(data.user);
    setNotice("Your profile has been updated.");
    return true;
  }

  async function changePassword(form: FormData) {
    const data = await call(
      "/api/account",
      "PATCH",
      { action: "password", ...Object.fromEntries(form.entries()) },
      "Unable to change your password.",
    );
    if (!data) return false;
    setNotice("Your password has been changed.");
    return true;
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST", cache: "no-store" });
    } finally {
      // Full page load so no signed-in state survives in memory.
      window.location.replace("/");
    }
  }

  if (!user) {
    return <div style={{ minHeight: "100vh", background: "var(--bg)" }} aria-busy="true" />;
  }

  return (
    <Portal
      user={user}
      transactions={transactions}
      busy={busy}
      error={error}
      notice={notice}
      clearFeedback={clearFeedback}
      referrals={referrals}
      onRequest={requestTransaction}
      onTransfer={transfer}
      onReview={reviewTransaction}
      onSaveProfile={saveProfile}
      onChangePassword={changePassword}
      onRefresh={() => void refresh()}
      onLogout={logout}
    />
  );
}
