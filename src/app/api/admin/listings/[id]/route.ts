import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { parseListing } from "@/lib/listings";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

async function admin() {
  const session = await getSession();
  return session?.role === "admin";
}

/** Edit a listing, or just show/hide it with `{ active }`. */
export async function PATCH(request: Request, context: Context) {
  if (!(await admin())) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }
  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const { id } = await context.params;
  const onlyToggle = Object.keys(input).length === 1 && "active" in input;
  const fields = onlyToggle ? null : parseListing(input);
  if (fields && "error" in fields) return NextResponse.json(fields, { status: 400 });

  const listings = await updateStore((store) => {
    const listing = store.listings?.find((item) => item.id === id);
    if (!listing) return null;
    if (fields) Object.assign(listing, fields);
    else listing.active = input.active === true;
    return store.listings ?? [];
  });
  if (!listings) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }
  return NextResponse.json({ listings });
}

/** Delete a listing. Past allocations keep their label. */
export async function DELETE(_request: Request, context: Context) {
  if (!(await admin())) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }
  const { id } = await context.params;
  const listings = await updateStore((store) => {
    store.listings = (store.listings ?? []).filter((item) => item.id !== id);
    return store.listings;
  });
  return NextResponse.json({ listings });
}
