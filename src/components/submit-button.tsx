"use client";

import { useFormStatus } from "react-dom";

/** Tombol submit yang nonaktif dan menampilkan "Memproses…" selama form dikirim. */
export function SubmitButton({
  children,
  className,
  pendingLabel = "Memproses…",
  formAction,
}: {
  children: React.ReactNode;
  className?: string;
  pendingLabel?: string;
  formAction?: (form: FormData) => Promise<void>;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      formAction={formAction}
      disabled={pending}
      aria-disabled={pending}
      aria-busy={pending}
      className={`${className ?? ""} disabled:cursor-wait disabled:opacity-60`}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
