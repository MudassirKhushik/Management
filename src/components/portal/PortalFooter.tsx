// src/components/portal/PortalFooter.tsx
export function PortalFooter() {
  return (
    <footer className="print:hidden px-4 py-4 text-xs text-gray-600 md:px-8 border-t border-black/5">
      © {new Date().getFullYear()} · Powered by MY Digital Solutions
    </footer>
  );
}