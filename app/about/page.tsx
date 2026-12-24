import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Page, PageTitle } from "@/components/shell/page";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "How it works",
  description: "What you buy on ybrand, what it costs, what can go wrong and what happens to your data.",
};

/** Everything a careful person wants to know before paying. Each statement here describes what the code really does. */
export default function AboutPage() {
  return (
    <Page
      hero={
        <PageTitle text="You already pay these companies every week. ybrand shows you who they are and lets you own a piece of them.">
          How it works
        </PageTitle>
      }
    >
      <div className="grid gap-3.5 lg:grid-cols-2 lg:gap-5">
        <Part title="What you buy">
          <p>
            A token on the Solana network, made by an outside issuer such as xStocks or Ondo. It follows the
            price of one company&apos;s share, and you can hold a small part of one.
          </p>
          <p>
            It is not the share itself. You can&apos;t vote, and your rights come from the issuer&apos;s
            terms.
          </p>
          <p>
            ybrand isn&apos;t affiliated with, sponsored by or approved by the companies shown. Their names
            and logos belong to them.
          </p>
        </Part>
        <Part title="What it costs">
          <p>You pay in USDC, a digital dollar. The smallest buy is $1.</p>
          <p>
            ybrand pays the network fee. The price you get can be a little worse than the one on screen, and
            the exchange we use, Jupiter, may include a small fee in it.
          </p>
        </Part>
        <Part title="What can go wrong">
          <p>
            Prices fall as well as rise, and you can lose money. The token can trade above or below the real
            share, and selling can be harder when few people are trading.
          </p>
          <p>Only put in what you can afford to lose. Nothing in ybrand is advice to buy.</p>
        </Part>
        <Part title="Who can use it">
          <p>
            These tokens aren&apos;t offered to people in the US and some other countries. Check the rules
            where you live.
          </p>
        </Part>
        <Part title="The camera">
          <p>
            A photo goes to our AI provider to find the brand, and ybrand doesn&apos;t keep it. In Settings
            you can choose to send photos only when you press the button.
          </p>
          <p>The AI can be wrong about a product or a company.</p>
        </Part>
        <Part title="Your data">
          <p>
            You sign in with Google through Privy, which also creates your wallet. What a wallet holds and
            does is public on Solana.
          </p>
          <p>Your shelf, your picture and your settings stay on this device. We don&apos;t have a copy.</p>
        </Part>
      </div>
    </Page>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="grid content-start gap-2.5 text-[17px] lg:p-7">
      <h2 className="text-[20px] font-bold tracking-tight">{title}</h2>
      {children}
    </Card>
  );
}
