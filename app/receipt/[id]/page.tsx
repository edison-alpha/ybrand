import type { Metadata } from "next";
import { ReceiptPage } from "@/components/receipt/receipt";

// It only exists on the device that scanned it.
export const metadata: Metadata = { title: "Receipt", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ReceiptPage id={(await params).id} />;
}
