import Link from "next/link";
import { BOOKING_TYPES } from "./bookingTypes";

// Sits on the black band at the top of the dashboard.
export function NewBooking() {
  return (
    <nav aria-label="New booking">
      <ul className="grid grid-cols-5 gap-2 sm:gap-3">
        {BOOKING_TYPES.map(({ kind, name, path, Icon }) => (
          <li key={kind}>
            <Link
              href={`${path}/add`}
              aria-label={`New ${name.toLowerCase()} booking`}
              className="group flex h-full flex-col items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-1 py-3 text-xs font-medium text-white transition-colors hover:border-brand hover:bg-brand focus-visible:border-white focus-visible:outline-none sm:flex-row sm:px-3 sm:text-sm"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand text-white group-hover:bg-white group-hover:text-brand">
                <Icon />
              </span>
              {name}
              <span aria-hidden className="ml-auto hidden text-lg leading-none text-white/60 group-hover:text-white lg:block">+</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
