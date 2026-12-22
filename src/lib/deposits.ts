import { BANK_METHOD, type BankDetails } from "@/lib/client";

const env = (key: string) => process.env[key]?.trim() || "";

/**
 * Where clients send a deposit, from .env.local:
 * - crypto: DEPOSIT_ADDRESS_USDT, DEPOSIT_ADDRESS_BTC, ...
 * - bank: DEPOSIT_BANK_NAME, DEPOSIT_BANK_ACCOUNT_NAME,
 *   DEPOSIT_BANK_ACCOUNT_NUMBER and optionally DEPOSIT_BANK_ROUTING
 * A method with nothing configured is shown as unavailable.
 */
export function depositInfo(symbol: string): {
  address: string | null;
  bank: BankDetails | null;
} {
  if (symbol !== BANK_METHOD) {
    return { address: env(`DEPOSIT_ADDRESS_${symbol}`) || null, bank: null };
  }
  const bank = {
    bankName: env("DEPOSIT_BANK_NAME"),
    accountName: env("DEPOSIT_BANK_ACCOUNT_NAME"),
    accountNumber: env("DEPOSIT_BANK_ACCOUNT_NUMBER"),
    routing: env("DEPOSIT_BANK_ROUTING") || undefined,
  };
  const ready = bank.bankName && bank.accountName && bank.accountNumber;
  return { address: null, bank: ready ? bank : null };
}

export const depositAvailable = (symbol: string) => {
  const info = depositInfo(symbol);
  return Boolean(info.address || info.bank);
};
