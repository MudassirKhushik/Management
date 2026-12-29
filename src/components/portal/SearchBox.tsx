"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

// Puts the search text in the page address (?q=), where the server reads it.
export function SearchBox({ initial, placeholder }: { initial: string; placeholder: string }) {
  const [value, setValue] = useState(initial);
  const sent = useRef(initial);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const text = value.trim();
    if (text === sent.current) return;
    const timer = setTimeout(() => {
      sent.current = text;
      router.replace(text ? `${pathname}?q=${encodeURIComponent(text)}` : pathname, { scroll: false });
    }, 300);
    return () => clearTimeout(timer);
  }, [value, pathname, router]);

  return (
    <input
      type="search"
      aria-label={placeholder}
      placeholder={placeholder}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      className="w-full border bg-white text-sm sm:max-w-md"
    />
  );
}
