import { noStoreJson } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { myTickets } from "@/lib/queue/tickets";

export async function GET() {
  const { profile } = await getSession();
  if (!profile) return noStoreJson({ error: "Belum masuk" }, 401);
  return noStoreJson(await myTickets(profile.id));
}
