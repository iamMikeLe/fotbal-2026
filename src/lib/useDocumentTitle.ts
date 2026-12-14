import { useEffect } from "react";

const BRAND = "Fotbal planner";

// Sets the browser tab title to "<name> · Fotbal planner", or just the brand when there is no name.
// Every screen calls it, so the next screen's call replaces this one; nothing is restored on unmount.
export function useDocumentTitle(name?: string) {
  useEffect(() => {
    const trimmed = name?.trim();
    document.title = trimmed ? `${trimmed} · ${BRAND}` : BRAND;
  }, [name]);
}
