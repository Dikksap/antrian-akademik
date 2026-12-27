"use client";

import { useEffect, useState } from "react";

const INTERVAL = 5_000;

/**
 * Mengambil JSON dari browser, lalu mengulanginya selama tab terlihat.
 * `renderedAt` berubah setiap kali server merender ulang halaman (mis. sesudah server action),
 * sehingga data langsung diambil lagi. Saat gagal, data terakhir tetap dipakai.
 */
export function useLive<T>(url: string, renderedAt?: string) {
  const [result, setResult] = useState<{ url: string; data?: T; failed: boolean }>({ url, failed: false });

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let busy = false;

    // Permintaan berikutnya dijadwalkan setelah yang sekarang selesai, agar tidak tumpang tindih.
    async function load() {
      if (busy) return;
      busy = true;
      clearTimeout(timer);
      try {
        const response = await fetch(url, { cache: "no-store", signal: controller.signal });
        if (response.status === 401) return window.location.assign("/login");
        if (response.status === 403) return window.location.assign("/dashboard");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = (await response.json()) as T;
        setResult({ url, data, failed: false });
      } catch {
        if (controller.signal.aborted) return;
        setResult((old) => ({ url, data: old.url === url ? old.data : undefined, failed: true }));
      } finally {
        busy = false;
      }
      if (!controller.signal.aborted && document.visibilityState === "visible") {
        timer = setTimeout(load, INTERVAL);
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === "visible") void load();
    };
    void load();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [url, renderedAt]);

  // Data milik URL lain (mis. halaman sebelumnya) tidak boleh tampil.
  const current = result.url === url;
  return { data: current ? result.data : undefined, failed: current && result.failed };
}
