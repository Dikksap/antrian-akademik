import { OfficerPanel } from "@/components/officer-panel";
import { Flash, PageHeader, type Search } from "@/components/ui";
import { requireRole } from "@/lib/auth";

export default async function Peminjaman({ searchParams }: { searchParams: Search }) {
  await requireRole("admin");

  return (
    <>
      <Flash params={await searchParams} />
      <PageHeader title="Peminjaman" description="Serahkan barang, terima pengembalian, dan lihat yang terlambat." />
      <OfficerPanel renderedAt={new Date().toISOString()} />
    </>
  );
}
