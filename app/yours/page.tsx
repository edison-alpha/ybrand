import type { Metadata } from "next";
import { Page } from "@/components/shell/page";
import { Yours } from "@/components/yours/yours";

export const metadata: Metadata = { title: "Wallet" };

export default function YoursPage() {
  return (
    <Page>
      <Yours />
    </Page>
  );
}
