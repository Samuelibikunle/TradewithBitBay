import type { Metadata } from "next";
import { LoginForm } from "@/components/site/AuthForms";
import { AuthShell } from "@/components/site/AuthShell";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      intro="Sign in to check your balance, submit requests and manage your portfolio."
    >
      <LoginForm />
    </AuthShell>
  );
}
