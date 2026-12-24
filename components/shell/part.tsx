import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

/** The columns of a page of text: How it works, the terms and the privacy policy. */
export function Parts({ children }: { children: ReactNode }) {
  return <div className="grid gap-3.5 lg:grid-cols-2 lg:gap-5">{children}</div>;
}

export function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="grid content-start gap-2.5 text-[17px] lg:p-7">
      <h2 className="text-[20px] font-bold tracking-tight">{title}</h2>
      {children}
    </Card>
  );
}
