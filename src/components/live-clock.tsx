"use client";

import { useEffect, useState } from "react";

const TIME = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const DATE = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** Jam dan tanggal WIB untuk layar antrian; dirender setelah mount agar tidak berbeda dengan server. */
export function LiveClock() {
  const [time, setTime] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setTime(TIME.format(now));
      setDate(DATE.format(now));
    };
    tick();
    const timer = setInterval(tick, 1_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="text-left sm:text-right">
      <p className="num text-2xl font-semibold tracking-tight text-white sm:text-4xl">
        {time ?? "--:--:--"}
      </p>
      <p className="mt-1 whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.18em] text-white/60 sm:text-xs">
        {date ? `${date} · WIB` : "Waktu Indonesia Barat"}
      </p>
    </div>
  );
}
