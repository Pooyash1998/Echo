"use client";

import { useEffect, useRef, useState } from "react";

/** Poll a JSON endpoint every `ms` while the tab is visible (no SWR, per CLAUDE.md). */
export function usePoll<T>(url: string, initial: T, parse: (v: unknown) => T, ms = 3000): T {
  const [data, setData] = useState<T>(initial);
  const parseRef = useRef(parse);
  useEffect(() => {
    parseRef.current = parse;
  }, [parse]);
  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (res.ok && !stopped) setData(parseRef.current(await res.json()));
      } catch {
        // Offline or server restarting: keep showing the last good data.
      }
    };
    const id = setInterval(tick, ms);
    document.addEventListener("visibilitychange", tick);
    return () => {
      stopped = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [url, ms]);
  return data;
}
