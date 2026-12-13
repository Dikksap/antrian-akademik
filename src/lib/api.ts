/** Respons JSON untuk data antrian: selalu terbaru, tidak disimpan di cache mana pun. */
export const noStoreJson = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
