import { useEffect, useRef, useState } from "react";
import { dashboardMessages } from "../i18n/dashboard";
import { useI18n } from "../lib/useI18n";

const COPIED_MS = 1500;

type Status = "idle" | "copied" | "failed";

export default function CopyLinkButton({ link }: { link: string }) {
  const { t } = useI18n();
  const [status, setStatus] = useState<Status>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(link);
      setStatus("copied");
      timer.current = setTimeout(() => setStatus("idle"), COPIED_MS);
    } catch {
      setStatus("failed");
    }
  };

  return (
    <div className="flex flex-col items-stretch gap-1">
      <button type="button" onClick={copy} className="btn btn-sm btn-outline">
        {status === "copied" ? t(dashboardMessages, "copied") : t(dashboardMessages, "copyLink")}
      </button>
      {status === "failed" && (
        <span role="alert" className="text-xs text-error text-center max-w-24">
          {t(dashboardMessages, "copyFailed")}
        </span>
      )}
    </div>
  );
}
