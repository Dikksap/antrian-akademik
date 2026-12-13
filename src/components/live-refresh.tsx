"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/browser";

/** Memuat ulang data server saat antrian berubah; polling 30 dtk sebagai cadangan. */
export function LiveRefresh() {
  const router = useRouter();
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("board")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "board_signal" }, () =>
        router.refresh(),
      )
      .subscribe();
    const timer = setInterval(() => router.refresh(), 30_000);
    return () => {
      clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, [router]);
  return null;
}
