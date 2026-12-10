import type { Metadata } from "next";
import { RegisterForm } from "@/components/site/AuthForms";
import { AuthShell } from "@/components/site/AuthShell";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your account"
      intro="Join Tradewithbitbay and start building a portfolio."
    >
      <RegisterForm />
    </AuthShell>
  );
}
