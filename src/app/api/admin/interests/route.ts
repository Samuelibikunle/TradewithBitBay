import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readStore } from "@/lib/store";

export const runtime = "nodejs";

/** Launch-list sign-ups for copy trading and bots, newest first. */
export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }
  const store = await readStore();
  return NextResponse.json({
    interests: (store.interests ?? [])
      .slice()
      .reverse()
      .map((item) => {
        const user = store.users.find((u) => u.id === item.userId);
        return { ...item, name: user?.name ?? "Account unavailable", email: user?.email ?? "" };
      }),
  });
}
