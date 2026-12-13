import Link from "next/link";

export default function Home() {
  return (
    <div className="py-16 text-center">
      <h1>Antrian Layanan Akademik</h1>
      <p className="mb-8 text-slate-600">
        Universitas Muhammadiyah Pringsewu — ambil nomor dari mana saja, dapatkan pemberitahuan
        lewat WhatsApp atau Telegram.
      </p>
      <div className="flex justify-center gap-3">
        <Link className="btn" href="/login">Masuk</Link>
        <Link className="btn-alt" href="/daftar">Daftar</Link>
        <Link className="btn-alt" href="/display">Layar antrian</Link>
      </div>
    </div>
  );
}
