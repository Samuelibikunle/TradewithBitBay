import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readStore, updateStore } from "@/lib/store";
import { returnsOverview } from "@/lib/returnsOverview";

export const runtime = "nodejs";

/** Remove a recorded result that hasn't been applied yet. */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }
  const { id } = await context.params;
  const result = await updateStore((store) => {
    const entry = store.returns?.find((item) => item.id === id);
    if (!entry) return { error: "Result not found.", status: 404 };
    if (entry.appliedAt) {
      return { error: "This result has already been applied to client accounts.", status: 409 };
    }
    store.returns = store.returns?.filter((item) => item.id !== id);
    return { ok: true };
  });
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(returnsOverview(await readStore()));
}
