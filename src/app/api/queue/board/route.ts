import { noStoreJson } from "@/lib/api";
import { publicBoard } from "@/lib/queue/tickets";

export const dynamic = "force-dynamic";

/** Publik: tanpa data pribadi. */
export async function GET() {
  return noStoreJson(await publicBoard());
}
