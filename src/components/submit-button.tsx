"use client";

import { useFormStatus } from "react-dom";

/** Tombol submit yang nonaktif dan menampilkan "Memproses…" selama form dikirim. */
export function SubmitButton({
  children,
  className,
  pendingLabel = "Memproses…",
}: {
  children: React.ReactNode;
  className?: string;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      aria-busy={pending}
      className={`${className ?? ""} disabled:cursor-wait disabled:opacity-60`}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
