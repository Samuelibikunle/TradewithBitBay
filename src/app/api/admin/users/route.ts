import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { adminUserList } from "@/lib/adminUsers";
import { readStore } from "@/lib/store";

export const runtime = "nodejs";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }
  return NextResponse.json(
    { users: adminUserList(await readStore()) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
