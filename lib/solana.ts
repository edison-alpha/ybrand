export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const txUrl = (signature: string): string => `https://explorer.solana.com/tx/${signature}`;
export const addressUrl = (address: string): string => `https://explorer.solana.com/address/${address}`;
export const isAddress = (s: unknown): s is string =>
  typeof s === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
