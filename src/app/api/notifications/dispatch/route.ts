import { dispatchNotifications } from "@/lib/notifications/dispatch";

export const maxDuration = 60;

async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  return Response.json(await dispatchNotifications(50));
}

export const GET = handle; // uji manual / penjadwal eksternal
export const POST = handle; // penjadwal per menit (pg_cron)
