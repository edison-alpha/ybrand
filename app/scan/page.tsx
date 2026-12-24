import type { Metadata } from "next";
import { Scanner } from "@/components/scan/scanner";

export const metadata: Metadata = { title: "Scan" };

export default async function ScanPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  return <Scanner start={(await searchParams).mode === "receipt" ? "receipt" : "brand"} />;
}
