import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";

/** Marks all of the signed-in client's notifications as read. */
export async function POST() {
  const session = await getSession();
  if (!session || session.role !== "client") {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }
  await updateStore((store) => {
    const account = store.users.find((user) => user.id === session.id && !user.suspended);
    for (const notice of account?.notifications ?? []) notice.read = true;
  });
  return NextResponse.json({ ok: true });
}
