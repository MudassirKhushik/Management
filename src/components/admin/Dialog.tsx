"use client";

import { useEffect, useRef } from "react";

// Native <dialog>: Escape to close, focus trap and backdrop come from the browser.
export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-[#121212] shadow-xl backdrop:bg-black/50"
    >
      <h2 className="text-lg font-bold mb-4">{title}</h2>
      {children}
    </dialog>
  );
}

export const dialogInput =
  "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#D2232A]/40";
