import Link from "next/link";

type Props = { path: string; q: string; page: number; pageSize: number; total: number };

export function Pager({ path, q, page, pageSize, total }: Props) {
  if (total === 0) return null;
  const pages = Math.ceil(total / pageSize);
  const href = (n: number) => {
    const params = new URLSearchParams({ ...(q && { q }), ...(n > 1 && { page: String(n) }) });
    return params.size ? `${path}?${params}` : path;
  };
  const link = "rounded-lg border border-ink/15 bg-white px-3 py-2 font-medium text-ink hover:bg-paper";
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 border-t border-ink/10 px-5 py-3 text-sm text-gray-600">
      <span>
        {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total}
      </span>
      {pages > 1 && (
        <span className="flex gap-2">
          {page > 1 && <Link href={href(page - 1)} className={link}>Previous</Link>}
          {page < pages && <Link href={href(page + 1)} className={link}>Next</Link>}
        </span>
      )}
    </nav>
  );
}
