import Link from "next/link";
import { signOut } from "../../../auth";

const BRAND = "#D2232A";
const LINKS = [
  { href: "/admin", name: "Agencies" },
  { href: "/admin/add", name: "Add agency" },
  { href: "/admin/notices", name: "Notices" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* A bar on top on phones and tablets, a column on the left on a computer. */}
      <aside className="sticky top-0 z-20 grid shrink-0 grid-cols-[1fr_auto] items-center bg-ink text-white lg:static lg:flex lg:w-64 lg:flex-col lg:items-stretch">
        <div className="px-4 py-3 lg:border-b lg:border-white/10 lg:px-6 lg:pb-5 lg:pt-7">
          <p className="text-base font-black uppercase leading-none tracking-tight lg:text-lg">
            <span style={{ color: BRAND }}>MY</span> <span className="text-[11px] font-semibold tracking-[0.15em] text-white/70">Digital Solutions</span>
          </p>
          <p className="mt-1 text-xs uppercase tracking-widest text-white/70">Super Admin</p>
        </div>

        <nav className="col-span-2 row-start-2 flex gap-1 border-t border-white/10 px-2 py-1.5 lg:flex-1 lg:flex-col lg:border-0 lg:px-3 lg:py-5">
          {LINKS.map(({ href, name }) => (
            <Link key={href} href={href} className="flex-1 whitespace-nowrap rounded-lg px-3 py-2.5 text-center text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white lg:flex-none lg:px-4 lg:text-left">
              {name}
            </Link>
          ))}
        </nav>

        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/portal/login" });
          }}
          className="col-start-2 row-start-1 px-2 lg:border-t lg:border-white/10 lg:px-6 lg:py-5"
        >
          <button className="px-3 py-2.5 text-left text-sm font-semibold text-white/85 transition-colors hover:text-white lg:w-full lg:px-0 lg:py-0">Log out</button>
        </form>
      </aside>
      <main className="min-w-0 flex-1 bg-paper">{children}</main>
    </div>
  );
}