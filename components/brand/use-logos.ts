"use client";

import { useQuery } from "@tanstack/react-query";
import SAVED from "@/lib/catalog-logos.json";
import { api } from "@/lib/api";

/** Company pictures by brand id. The wallet page asks for them early, so the swap sheet opens with them in place. */
export const useLogos = (): Record<string, string> =>
  useQuery({
    queryKey: ["logos"],
    queryFn: async () => ({
      ...SAVED,
      ...Object.fromEntries((await api.markets()).flatMap((m) => (m.image ? [[m.id, m.image]] : []))),
    }),
    staleTime: Infinity,
  }).data ?? SAVED;

/** Saved pictures of every listed stock. A file of its own, loaded once somebody searches. */
export const useStockLogos = (enabled: boolean): Record<string, string> | undefined =>
  useQuery({
    queryKey: ["stock-logos"],
    queryFn: async (): Promise<Record<string, string>> => (await import("@/lib/stock-logos.json")).default,
    enabled,
    staleTime: Infinity,
  }).data;
