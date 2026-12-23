import type { Metadata } from "next";
import { Yours } from "@/components/yours/yours";

export const metadata: Metadata = { title: "Wallet" };

export default function YoursPage() {
  return (
    <main className="mx-auto max-w-160 px-4 pt-[max(28px,env(safe-area-inset-top))] pb-32">
      <Yours />
    </main>
  );
}
