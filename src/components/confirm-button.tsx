"use client";

import { SubmitButton } from "./submit-button";

/** Tombol submit untuk aksi yang tidak bisa dibatalkan: minta konfirmasi dulu. */
export function ConfirmButton({ message, className = "btn-danger", formAction, children }: {
  message: string;
  formAction?: (form: FormData) => Promise<void>;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span onClick={(e) => !window.confirm(message) && e.preventDefault()}>
      <SubmitButton className={className} formAction={formAction}>{children}</SubmitButton>
    </span>
  );
}
