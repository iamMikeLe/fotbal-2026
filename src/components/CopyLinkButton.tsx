import { useEffect, useRef, useState } from "react";
import { admin } from "../i18n/admin";
import { useI18n } from "../lib/useI18n";

const COPIED_MS = 1500;

type Status = "idle" | "copied" | "failed";

export default function CopyLinkButton({
  link,
  className = "btn-sm btn-outline",
}: {
  link: string;
  className?: string;
}) {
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
      <button type="button" onClick={copy} className={`btn ${className}`}>
        {status === "copied" ? t(admin, "copied") : t(admin, "copyLink")}
      </button>
      {status === "failed" && (
        <span role="alert" className="text-xs text-error text-center max-w-24">
          {t(admin, "copyFailed")}
        </span>
      )}
    </div>
  );
}
