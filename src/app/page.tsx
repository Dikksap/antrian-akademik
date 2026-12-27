import Link from "next/link";

const FEATURES = [
  {
    title: "Katalog buku dan alat",
    body: "Lihat stok, siapa yang sedang meminjam, sampai kapan, dan berapa orang yang antri.",
    icon: (
      <>
        <rect x="4" y="4" width="6" height="16" rx="1.5" />
        <rect x="14" y="4" width="6" height="16" rx="1.5" />
      </>
    ),
  },
  {
    title: "Pengingat WhatsApp & Telegram",
    body: "Pesan sehari sebelum batas, pada hari pengembalian, dan setiap hari bila terlambat.",
    icon: (
      <>
        <path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6" />
        <path d="M10.5 19a2 2 0 0 0 3 0" />
      </>
    ),
  },
  {
    title: "Antrian yang adil",
    body: "Saat stok habis, giliran mengikuti urutan. Yang terdepan diberi tahu begitu barang kembali.",
    icon: <path d="M4 7h16M4 12h11M4 17h6" />,
  },
];

const EXAMPLE = [
  { name: "Proyektor", stock: "Stok 0 dari 1", note: "Dipinjam kelas 6 · antrian 2 orang" },
  { name: "Atlas Indonesia", stock: "Stok 3 dari 5", note: "Bisa langsung dipinjam" },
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
              <path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5Z" />
              <path d="M12 6.5v13" />
            </svg>
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-slate-900">Perpustakaan</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">SDN 02 Sukaagung Barat</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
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
                SDN 02 Sukaagung Barat
              </span>

              <h1 className="mt-5 max-w-xl text-4xl font-bold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">
                Pinjam buku dan alat, tanpa lupa mengembalikan.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
                Lihat katalog, ikut antrian bila stok habis, dan terima pengingat lewat WhatsApp atau
                Telegram sebelum batas pengembalian.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/daftar" className="btn">
                  Daftar sebagai siswa
                </Link>
                <Link href="/login" className="btn-alt">
                  Sudah punya akun
                </Link>
              </div>

              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
                {["Pengingat otomatis", "Antrian berurutan", "Riwayat tercatat"].map((item) => (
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
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/40">Contoh katalog</p>
                <div className="mt-4 grid gap-3">
                  {EXAMPLE.map((row) => (
                    <div key={row.name} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-base font-semibold text-white">{row.name}</p>
                        <p className="num text-xs font-medium text-brand-200">{row.stock}</p>
                      </div>
                      <p className="mt-1 text-xs text-white/50">{row.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-slate-100 bg-slate-50/70">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Satu tempat untuk peminjaman</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Setiap peminjaman tercatat, sehingga admin tahu barang mana yang belum kembali.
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
          <span>SDN 02 Sukaagung Barat</span>
          <span>Peminjaman buku dan alat perpustakaan</span>
        </div>
      </footer>
    </div>
  );
}
