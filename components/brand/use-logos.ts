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
