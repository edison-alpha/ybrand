import type { Metadata } from "next";
import { Shelf } from "@/components/shelf/shelf";
import { Page, PageTitle } from "@/components/shell/page";

export const metadata: Metadata = { title: "My shelf" };

export default function ShelfPage() {
  return (
    <Page hero={<PageTitle text="Every brand you find lands here.">My shelf</PageTitle>}>
      <Shelf />
    </Page>
  );
}
