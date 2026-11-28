"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { usePoll } from "@/lib/use-poll";

const Latest = z.union([z.object({ latestResultId: z.string() }), z.object({ gone: z.literal(true) })]);
const parse = (v: unknown) => {
  const r = Latest.parse(v);
  return "gone" in r ? null : r.latestResultId;
};

/**
 * Polls every 3 s; when a newer result exists (e.g. parent answers arrived) jump to it.
 * If the result no longer exists (demo reset), go back to the dashboard.
 */
export function ResultLive({ id }: { id: string }) {
  const router = useRouter();
  const latest = usePoll<string | null>(`/api/results/${id}?poll=1`, id, parse);
  useEffect(() => {
    if (latest === null) router.replace("/dashboard");
    else if (latest !== id) router.replace(`/results/${latest}`);
  }, [latest, id, router]);
  return null;
}
