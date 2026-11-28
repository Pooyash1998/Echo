"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { usePoll } from "@/lib/use-poll";

const Latest = z.object({ latestResultId: z.string() });
const parse = (v: unknown) => Latest.parse(v).latestResultId;

/** Polls every 3 s; when a newer result exists (e.g. parent answers arrived) jump to it. */
export function ResultLive({ id }: { id: string }) {
  const router = useRouter();
  const latest = usePoll(`/api/results/${id}`, id, parse);
  useEffect(() => {
    if (latest !== id) router.replace(`/results/${latest}`);
  }, [latest, id, router]);
  return null;
}
