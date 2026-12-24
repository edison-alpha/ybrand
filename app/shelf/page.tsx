import type { Metadata } from "next";
import { Shelf } from "@/components/shelf/shelf";
import { Page, PageTitle } from "@/components/shell/page";

export const metadata: Metadata = { title: "My shelf" };

export default function ShelfPage() {
  return (
    <Page>
      <PageTitle>My shelf</PageTitle>
      <Shelf />
    </Page>
  );
}
