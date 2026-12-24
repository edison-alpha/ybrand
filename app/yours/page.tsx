import type { Metadata } from "next";
import { Yours } from "@/components/yours/yours";

export const metadata: Metadata = { title: "Wallet" };

export default function YoursPage() {
  return <Yours />;
}
