import Link from "next/link";
import { Card } from "@/components/ui/card";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-120 px-4 pt-32 text-center">
      <Card>
        <h1 className="text-[22px] font-bold tracking-tight">We can&apos;t find that company</h1>
        <p className="mt-1.5 mb-5 text-t2">It may not be listed, or the link is wrong.</p>
        <Link
          href="/"
          className="grid h-13 place-items-center rounded-full bg-ac text-base font-semibold text-acink"
        >
          See all brands
        </Link>
      </Card>
    </main>
  );
}
