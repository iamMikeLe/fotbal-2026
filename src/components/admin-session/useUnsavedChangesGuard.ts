import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

// Asks before the admin leaves with unsaved changes. The app uses BrowserRouter, which has no
// navigation blocker, so in-app links are caught on click and a reload or tab close falls back
// to the browser's own prompt. `runOrAsk` guards an action that leaves the page (like creating
// and opening another session). Returns the link or action waiting for an answer, if any.
export function useUnsavedChangesGuard(hasUnsavedChanges: boolean) {
  const navigate = useNavigate();
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = ""; // older browsers only show their prompt when this is set
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest("a");
      const href = link?.getAttribute("href");
      if (!link || !href?.startsWith("/") || link.target === "_blank") return;
      event.preventDefault();
      event.stopPropagation();
      setPendingPath(href);
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [hasUnsavedChanges]);

  return {
    pendingPath,
    isAsking: pendingPath !== null || pendingAction !== null,
    runOrAsk: (action: () => void) => {
      if (hasUnsavedChanges) setPendingAction(() => action);
      else action();
    },
    stay: () => {
      setPendingPath(null);
      setPendingAction(null);
    },
    leave: () => {
      if (pendingPath) navigate(pendingPath);
      pendingAction?.();
      setPendingPath(null);
      setPendingAction(null);
    },
  };
}
