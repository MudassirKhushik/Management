"use client";

import Link from "next/link";

type Props = { label: string; href?: string; newTab?: boolean; onClick?: () => void; disabled?: boolean; children: React.ReactNode };

// Small icon button used in table rows. The label is read out and shown on hover.
export function IconAction({ label, href, newTab, onClick, disabled, children }: Props) {
  const cls =
    "flex size-8 items-center justify-center rounded-lg text-gray-600 transition-colors hover:bg-brand hover:text-white disabled:opacity-50";
  if (href && newTab) {
    return <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className={cls}>{children}</a>;
  }
  if (href) return <Link href={href} aria-label={label} title={label} className={cls}>{children}</Link>;
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label} className={cls}>
      {children}
    </button>
  );
}
