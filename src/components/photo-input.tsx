"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Icon } from "./icons";

const MAX_SIDE = 800;

/** Memperkecil foto di browser, supaya foto kamera HP tetap muat dikirim. */
async function shrink(file: File) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff"; // PNG transparan tidak menjadi hitam
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.8));
  if (!blob) throw new Error("Gagal mengubah gambar");
  return new File([blob], "foto.jpg", { type: "image/jpeg" });
}

export function PhotoInput({ itemId, path }: { itemId?: number; path: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const form = input.current?.form;
    const clear = () => (setPreview(null), setError(""));
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const target = event.target;
    const file = target.files?.[0];
    setError("");
    setPreview(null);
    if (!file) return;
    // Selama diproses, form tidak bisa dikirim, sehingga foto asli yang besar tidak ikut terkirim.
    target.setCustomValidity("Foto sedang diproses, tunggu sebentar.");
    try {
      const small = await shrink(file);
      const files = new DataTransfer();
      files.items.add(small);
      target.files = files.files;
      setPreview(URL.createObjectURL(small));
    } catch {
      target.value = "";
      setError("Gambar tidak bisa dibaca. Pakai JPG atau PNG.");
    } finally {
      target.setCustomValidity("");
    }
  }

  const shown = preview ?? (path && `/api/items/${itemId}/photo?v=${path}`);
  return (
    <div className="flex flex-wrap items-center gap-3 sm:col-span-6">
      {shown ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={shown} alt="Foto barang" className="size-20 rounded-lg border border-slate-200 object-contain" />
      ) : (
        <div className="grid size-20 place-items-center rounded-xl bg-slate-100 text-slate-400 ring-1 ring-inset ring-slate-200/80">
          <Icon name="image" className="size-6" />
          <span className="sr-only">Tanpa foto</span>
        </div>
      )}
      <label className="field">
        <span className="label">Foto (boleh kosong)</span>
        <input ref={input} type="file" name="photo" accept="image/*" onChange={choose} className="max-w-xs text-xs" />
      </label>
      {path && (
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <input type="checkbox" name="remove_photo" />
          Hapus foto
        </label>
      )}
      {error && <p role="alert" className="w-full text-xs text-rose-600">{error}</p>}
    </div>
  );
}
