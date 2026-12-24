import Link from "next/link";
import { Page, PageTitle } from "@/components/shell/page";
import { Card } from "@/components/ui/card";

export default function NotFound() {
  return (
    <Page hero={<PageTitle>We can&apos;t find that company</PageTitle>}>
      <Card className="text-center">
        <p className="mt-1.5 mb-5 text-t2">It may not be listed, or the link is wrong.</p>
        <Link
          href="/"
          className="mx-auto grid h-13 max-w-80 place-items-center rounded-full bg-ac text-base font-semibold text-acink"
        >
          See all brands
        </Link>
      </Card>
    </Page>
  );
}
