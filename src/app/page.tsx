import Link from "next/link";

const FEATURES = [
  {
    title: "Ambil nomor dari mana saja",
    body: "Nomor diambil lewat ponsel sebelum berangkat. Tidak perlu berdiri di depan loket sejak pagi.",
    icon: (
      <>
        <rect x="6" y="3" width="12" height="18" rx="2.5" />
        <path d="M10 7h4M10 11h4M10 15h2" />
      </>
    ),
  },
  {
    title: "Notifikasi WhatsApp & Telegram",
    body: "Pemberitahuan saat giliran mendekat, saat nomor dipanggil, hingga layanan selesai.",
    icon: (
      <>
        <path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6" />
        <path d="M10.5 19a2 2 0 0 0 3 0" />
      </>
    ),
  },
  {
    title: "Layar antrian real-time",
    body: "Papan informasi di ruang layanan menampilkan nomor yang dipanggil dan sisa antrian.",
    icon: (
      <>
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <path d="M9 21h6M12 17v4" />
      </>
    ),
  },
];

const MOCK_BOARD = [
  { code: "A-014", counter: "Loket 2", waiting: 6 },
  { code: "B-007", counter: "Loket 1", waiting: 3 },
];

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-xl bg-brand-600 text-white shadow-sm"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 7h9M4 12h6M4 17h9" />
              <path d="m17 10.5 3 2.5-3 2.5" />
            </svg>
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-slate-900">Antrian Akademik</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">UMPRI</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Link href="/display" className="btn-ghost hidden px-3 py-2 text-xs sm:inline-flex sm:px-4 sm:text-sm">
            Layar antrian
          </Link>
          <Link href="/login" className="btn px-4 py-2 text-xs sm:text-sm">
            Masuk
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute -top-48 right-[-10%] size-[34rem] rounded-full bg-brand-200/40 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-56 left-[-10%] size-[30rem] rounded-full bg-sky-200/40 blur-3xl" />

          <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-8 lg:pb-24 lg:pt-16">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1 text-xs font-medium text-brand-700">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-500" />
                Universitas Muhammadiyah Pringsewu
              </span>

              <h1 className="mt-5 max-w-xl text-4xl font-bold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">
                Antrian layanan akademik tanpa menunggu di loket.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
                Ambil nomor dari mana saja, pantau posisi antrian, dan terima pemberitahuan lewat
                WhatsApp atau Telegram saat giliran Anda mendekat.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/daftar" className="btn">
                  Daftar sebagai mahasiswa
                </Link>
                <Link href="/display" className="btn-alt">
                  Lihat layar antrian
                </Link>
              </div>

              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
                {["Notifikasi otomatis", "Estimasi waktu tunggu", "Tanpa antre fisik"].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 text-emerald-500" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                      <path d="m5 12.5 4.5 4.5L19 7" />
                    </svg>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div aria-hidden="true" className="absolute inset-0 rotate-1 rounded-3xl bg-brand-600/10" />
              <div className="relative rounded-3xl border border-slate-800 bg-slate-950 p-5 shadow-2xl">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.2em] text-white/40">
                  <span>Layar antrian</span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-400">
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-400" />
                    Live
                  </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {MOCK_BOARD.map((row) => (
                    <div key={row.code} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-center">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">Layanan Akademik</p>
                      <p className="num mt-1 text-5xl font-bold tracking-tight text-white">{row.code}</p>
                      <p className="mt-1 text-sm font-medium text-brand-200">{row.counter}</p>
                      <p className="mt-1 text-[11px] text-white/40">Menunggu {row.waiting}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between rounded-xl bg-white/5 px-4 py-3 text-xs text-white/50">
                  <span>Jam layanan</span>
                  <span className="font-medium text-white/80">08.00 – 15.00 WIB</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-slate-100 bg-slate-50/70">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Satu alur untuk seluruh layanan</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Sistem mencatat waktu tunggu dan lama pelayanan setiap nomor, sehingga keputusan
                penambahan loket dapat didasarkan pada data.
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <article key={feature.title} className="card card-hover p-5">
                  <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
                      {feature.icon}
                    </svg>
                  </span>
                  <h3 className="mt-4 text-sm font-semibold text-slate-900">{feature.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{feature.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 py-6">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>Universitas Muhammadiyah Pringsewu</span>
          <span>Layanan akademik · Senin–Jumat, 08.00–15.00 WIB</span>
        </div>
      </footer>
    </div>
  );
}
