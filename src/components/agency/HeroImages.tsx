"use client";

import { useEffect, useState } from "react";

const SECONDS_PER_PHOTO = 6;

// Photos behind the headline. They change by themselves unless the visitor
// pauses them or has asked their device for less motion.
export function HeroImages({ photos }: { photos: string[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || photos.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setCurrent((c) => (c + 1) % photos.length), SECONDS_PER_PHOTO * 1000);
    return () => clearInterval(timer);
  }, [paused, photos.length]);

  return (
    <>
      <div aria-hidden className="absolute inset-0 -z-10">
        {photos.map((url, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={url}
            src={url}
            alt=""
            loading={i === 0 ? "eager" : "lazy"}
            className={`absolute inset-0 size-full object-cover transition-opacity duration-1000 ${i === current ? "opacity-100" : "opacity-0"}`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/25" />
      </div>
      {photos.length > 1 && (
        <div className="absolute bottom-6 left-5 md:left-auto z-10 flex items-center gap-2 md:right-8">
          {photos.map((url, i) => (
            <button
              key={url}
              type="button"
              aria-label={`Photo ${i + 1}`}
              aria-current={i === current}
              onClick={() => { setCurrent(i); setPaused(true); }}
              className="p-1.5"
            >
              <span className={`block h-1.5 rounded-full transition-all ${i === current ? "w-8 bg-white" : "w-3 bg-white/60"}`} />
            </button>
          ))}
          <button type="button" onClick={() => setPaused((p) => !p)} className="ml-2 rounded px-2 py-1 text-sm font-medium text-white underline underline-offset-4">
            {paused ? "Play" : "Pause"}
          </button>
        </div>
      )}
    </>
  );
}
