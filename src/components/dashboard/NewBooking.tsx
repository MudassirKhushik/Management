import Link from "next/link";
import { BOOKING_TYPES } from "./bookingTypes";

// Styled like an airport wayfinding sign.
export function NewBooking() {
  return (
    <nav aria-labelledby="new-booking" className="overflow-hidden rounded-lg bg-sign text-ink lg:flex">
      <h2 id="new-booking" className="flex items-center bg-ink px-5 py-3 font-display text-2xl font-bold text-sign lg:w-52">
        New booking
      </h2>
      <ul className="grid flex-1 grid-cols-5 divide-x divide-ink/20">
        {BOOKING_TYPES.map(({ kind, name, path, Icon }) => (
          <li key={kind}>
            <Link
              href={`${path}/add`}
              className="flex h-full flex-col items-center justify-center gap-1.5 px-1 py-4 text-xs font-semibold transition-colors hover:bg-ink hover:text-sign focus-visible:bg-ink focus-visible:text-sign focus-visible:outline-none sm:flex-row sm:gap-3 sm:text-base"
            >
              <span className="[&>svg]:size-7"><Icon /></span>
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
