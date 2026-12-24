import Link from "next/link";
import { BOOKING_TYPES } from "./bookingTypes";

export function NewBooking() {
  return (
    <nav aria-labelledby="new-booking" className="overflow-hidden rounded-lg bg-white text-ink lg:flex">
      <h2 id="new-booking" className="flex items-center bg-brand-deep px-5 py-3 font-display text-2xl font-bold text-white lg:w-52">
        New booking
      </h2>
      <ul className="grid flex-1 grid-cols-5 divide-x divide-brand-tint">
        {BOOKING_TYPES.map(({ kind, name, path, Icon }) => (
          <li key={kind}>
            <Link
              href={`${path}/add`}
              className="group flex h-full flex-col items-center justify-center gap-1.5 px-1 py-4 text-xs font-semibold transition-colors hover:bg-brand hover:text-white focus-visible:bg-brand focus-visible:text-white focus-visible:outline-none sm:flex-row sm:gap-3 sm:text-base"
            >
              <span className="text-brand group-hover:text-white group-focus-visible:text-white [&>svg]:size-7"><Icon /></span>
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
