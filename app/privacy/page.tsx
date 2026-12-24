import type { Metadata } from "next";
import { Page, PageTitle } from "@/components/shell/page";
import { Part, Parts } from "@/components/shell/part";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What ybrand does with your data, and who receives it.",
};

/** Each statement here describes what the code really does. Change it together with the code. */
export default function PrivacyPage() {
  return (
    <Page
      footer
      hero={
        <PageTitle text="What happens to your data. Last changed on 24 December 2026.">Privacy</PageTitle>
      }
    >
      <Parts>
        <Part title="Signing in">
          <p>
            You sign in with Google through Privy. Privy receives your name and email address from Google, and
            makes and guards your wallet.
          </p>
        </Part>
        <Part title="Photos">
          <p>
            A photo you scan goes through our server to our AI provider to find the brand. We don&apos;t keep
            it. In Settings you can choose to send photos only when you press the button.
          </p>
          <p>
            From a receipt we read the shop, the date, the amounts and the items. Card and member numbers are
            left out. The result stays in this browser, where you can delete it.
          </p>
        </Part>
        <Part title="Your wallet is public">
          <p>
            What a wallet holds and does can be seen by anyone on Solana, for good. We can&apos;t change or
            delete it.
          </p>
        </Part>
        <Part title="On your device">
          <p>
            Your shelf, your receipts, your picture and your settings stay in this browser. We don&apos;t have
            a copy, and clearing the browser&apos;s data removes them.
          </p>
          <p>
            Two cookies remember that you have seen the welcome screens. Privy uses its own to keep you signed
            in.
          </p>
        </Part>
        <Part title="Who else receives data">
          <p>
            To show prices and carry out a trade, our server asks CoinGecko, Yahoo Finance, Jupiter and a
            Solana provider. Jupiter and Solana get your wallet&apos;s address.
          </p>
          <p>
            Like any website, our servers and hosts see your IP address and may keep it in technical logs.
          </p>
        </Part>
        <Part title="What we don't do">
          <p>We don&apos;t sell your data, show ads or keep a database of the people who use ybrand.</p>
        </Part>
      </Parts>
    </Page>
  );
}
