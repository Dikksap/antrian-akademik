"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef } from "react";

/** Popup yang dibuka lewat URL; menutupnya kembali ke `closeHref`. */
export function Modal({ title, closeHref, children }: {
  title: string;
  closeHref: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={heading}
      className="modal"
      onClose={() => router.replace(closeHref, { scroll: false })}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={heading}>{title}</h2>
        <button type="button" className="btn-ghost px-3 py-2" onClick={() => dialog.current?.close()}>
          Tutup
        </button>
      </div>
      {children}
    </dialog>
  );
}
