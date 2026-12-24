import type { Metadata } from "next";
import Link from "next/link";
import { Page, PageTitle } from "@/components/shell/page";
import { Part, Parts } from "@/components/shell/part";

export const metadata: Metadata = {
  title: "Terms",
  description: "What you agree to when you use ybrand.",
};

export default function TermsPage() {
  return (
    <Page
      footer
      hero={
        <PageTitle text="What you agree to when you use ybrand. Last changed on 24 December 2026.">
          Terms
        </PageTitle>
      }
    >
      <Parts>
        <Part title="What ybrand does">
          <p>
            ybrand finds the company behind a product and lets you buy a token that follows that
            company&apos;s share price. The tokens are made by outside issuers, and trades go through the
            exchange Jupiter on the Solana network.
          </p>
          <p>We don&apos;t issue the tokens, and we never hold your money or your tokens.</p>
        </Part>
        <Part title="Who can use it">
          <p>
            You must be an adult where you live. The tokens aren&apos;t offered to people in the US and some
            other countries, and you are responsible for knowing whether you may buy them.
          </p>
        </Part>
        <Part title="What you buy">
          <p>
            A token is not a share. You can&apos;t vote, and your rights come from the issuer&apos;s own
            terms. Read them before you buy.
          </p>
        </Part>
        <Part title="Risk">
          <p>
            Prices can fall and you can lose everything you put in. A token can trade above or below the real
            share, and it may be hard to sell.
          </p>
          <p>Nothing in ybrand is advice to buy or sell.</p>
        </Part>
        <Part title="Your wallet">
          <p>
            You sign in with Google and a wallet is made for you through Privy. Keep your Google account safe:
            whoever gets into it can use your wallet.
          </p>
          <p>A transaction on Solana is final. We can&apos;t undo it or bring money back.</p>
        </Part>
        <Part title="Costs">
          <p>
            We pay the network fee. The price you get can differ a little from the one on screen, and Jupiter
            may include a fee in it. We can stop paying the network fee, and the app will say so before you
            buy.
          </p>
        </Part>
        <Part title="Brands">
          <p>
            ybrand isn&apos;t affiliated with, sponsored by or approved by the companies shown. Their names
            and logos belong to them and are there only to tell you which company is meant.
          </p>
        </Part>
        <Part title="No guarantee">
          <p>
            The camera&apos;s AI can be wrong, prices can be late and the service can be down. We offer ybrand
            as it is, and as far as the law allows we aren&apos;t liable for losses from using it.
          </p>
          <p>Don&apos;t use ybrand to break the law, or try to break or overload it.</p>
        </Part>
        <Part title="Changes">
          <p>
            When these terms change, the date at the top changes too. If you keep using ybrand after that, you
            accept the new terms.
          </p>
        </Part>
        <Part title="Your data">
          <p>
            The{" "}
            <Link href="/privacy" className="underline">
              privacy policy
            </Link>{" "}
            says what we use and who receives it.
          </p>
        </Part>
      </Parts>
    </Page>
  );
}
