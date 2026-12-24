"use client";

export default function PortalError({ retry }: { error: Error; retry: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md p-10 text-center">
      <h1 className="text-lg font-bold text-[#121212]">This page could not be loaded</h1>
      <p className="mt-2 text-sm text-gray-600">Your data is safe. Please try again in a moment.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-5 rounded-lg bg-[#121212] px-5 py-2.5 text-sm font-semibold text-white"
      >
        Try again
      </button>
    </div>
  );
}
