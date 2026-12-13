import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Antrian Layanan Akademik UMPRI",
  description: "Sistem informasi manajemen antrian dengan notifikasi WhatsApp dan Telegram",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <main className="mx-auto max-w-4xl p-4 sm:p-6">{children}</main>
      </body>
    </html>
  );
}
