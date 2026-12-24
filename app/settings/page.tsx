import type { Metadata } from "next";
import { Settings } from "@/components/settings/settings";
import { Page, PageTitle } from "@/components/shell/page";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Page hero={<PageTitle>Settings</PageTitle>}>
      <Settings />
    </Page>
  );
}
