import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getAddress, isAddress, verifyMessage } from "viem";
import { getSession } from "@/lib/auth";
import { publicAccount, readStore, updateStore } from "@/lib/store";

export const runtime = "nodejs";

const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });

/** The exact text the wallet signs. Must match the client's copy. */
const challenge = (address: string, nonce: string) =>
  `Tradewithbitbay wallet verification\n\nI confirm that I own this wallet:\n${address}\n\nThis does not cost anything or move funds.\nNonce: ${nonce}`;

async function client() {
  const session = await getSession();
  return session?.role === "client" ? session : null;
}

/** Linked wallets, plus a fresh challenge for linking another. */
export async function GET(request: Request) {
  const session = await client();
  if (!session) return fail("Sign in to continue.", 401);
  const address = new URL(request.url).searchParams.get("address") ?? "";
  if (address && !isAddress(address)) return fail("That isn't a valid wallet address.");

  const nonce = randomBytes(16).toString("hex");
  const result = await updateStore((store) => {
    const account = store.users.find((user) => user.id === session.id && !user.suspended);
    if (!account) return null;
    if (address) account.walletNonce = nonce;
    return account.wallets ?? [];
  });
  if (!result) return fail("Account not found.", 404);
  return NextResponse.json({
    wallets: result,
    message: address ? challenge(getAddress(address), nonce) : null,
  });
}

/** Verify a signed challenge and link the wallet. */
export async function POST(request: Request) {
  const session = await client();
  if (!session) return fail("Sign in to continue.", 401);
  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return fail("Invalid request.");
  }
  const raw = String(input.address ?? "");
  const signature = String(input.signature ?? "");
  const walletName = String(input.walletName ?? "Wallet").trim().slice(0, 40) || "Wallet";
  if (!isAddress(raw) || !/^0x[0-9a-fA-F]+$/.test(signature)) {
    return fail("The wallet response was incomplete. Please try again.");
  }
  const address = getAddress(raw);

  const account = (await readStore()).users.find((user) => user.id === session.id && !user.suspended);
  if (!account?.walletNonce) return fail("Start the connection again.", 409);
  let valid = false;
  try {
    valid = await verifyMessage({
      address,
      message: challenge(address, account.walletNonce),
      signature: signature as `0x${string}`,
    });
  } catch {
    valid = false;
  }
  if (!valid) return fail("The signature didn't match this wallet.", 403);

  const result = await updateStore((store) => {
    const owner = store.users.find((user) => user.id === session.id && !user.suspended);
    if (!owner) return { error: "Account not found." };
    if (
      store.users.some(
        (user) =>
          user.id !== owner.id && user.wallets?.some((w) => w.address === address),
      )
    ) {
      return { error: "This wallet is already linked to another account." };
    }
    delete owner.walletNonce;
    owner.wallets = (owner.wallets ?? []).filter((w) => w.address !== address);
    owner.wallets.push({ address, walletName, linkedAt: new Date().toISOString() });
    return { user: publicAccount(owner), wallets: owner.wallets };
  });
  if ("error" in result) return fail(String(result.error), 409);
  return NextResponse.json(result);
}

/** Unlink a wallet. */
export async function DELETE(request: Request) {
  const session = await client();
  if (!session) return fail("Sign in to continue.", 401);
  const address = new URL(request.url).searchParams.get("address") ?? "";
  const result = await updateStore((store) => {
    const owner = store.users.find((user) => user.id === session.id && !user.suspended);
    if (!owner) return null;
    owner.wallets = (owner.wallets ?? []).filter(
      (w) => w.address.toLowerCase() !== address.toLowerCase(),
    );
    return owner.wallets;
  });
  if (!result) return fail("Account not found.", 404);
  return NextResponse.json({ wallets: result });
}
