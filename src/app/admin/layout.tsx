import { AdminSidebar } from "@/components/admin-sidebar";
import { requireRole } from "@/lib/auth";

// Layout tidak dirender ulang saat berpindah halaman: setiap halaman tetap memanggil `requireRole` sendiri.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("admin");
  return (
    <div className="min-h-dvh">
      <AdminSidebar name={profile.name} />
      <div className="lg:pl-64">
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-9">{children}</main>
      </div>
    </div>
  );
}
