import { useState } from "react";
import CopyLinkButton from "./CopyLinkButton";
import { shareMessages } from "../i18n/share";
import { formatSessionWhen, paidCounts } from "../lib/sessions";
import { useI18n } from "../lib/useI18n";
import type { Session } from "../types";

function spotsKey(count: number, language: string) {
  const category = new Intl.PluralRules(language).select(count);
  return category === "one" ? "spotsLeftOne" : category === "few" ? "spotsLeftFew" : "spotsLeftMany";
}

// Closing the share sheet (AbortError) or tapping again while it is open
// (InvalidStateError) is not a failure.
const SILENT_ERRORS = ["AbortError", "InvalidStateError"];

type Props = {
  session: Session;
  link: string;
  // What to show where the browser can't share (most desktops): the copy-link
  // button, or nothing when the screen already has one.
  fallback?: "copy" | "none";
  // Replaces the default look of the button (and of the copy fallback, at 44 px).
  buttonClassName?: string;
};

// Opens the phone's share sheet with the game and its link.
export default function ShareButton({ session, link, fallback = "copy", buttonClassName }: Props) {
  const { t, language } = useI18n();
  const [failed, setFailed] = useState(false);
  const [sharing, setSharing] = useState(false);

  const left = session.capacity - paidCounts(session).total;
  const spots =
    left > 0 ? t(shareMessages, spotsKey(left, language)).replace("{count}", String(left)) : t(shareMessages, "noSpotsLeft");
  const when = formatSessionWhen(session.date, session.endDate, t(shareMessages, "dateTba"), language);
  const data: ShareData = { title: session.title, text: `${session.title} ${when}, ${spots}`, url: link };

  if (typeof navigator.share !== "function" || navigator.canShare?.(data) === false) {
    if (fallback === "none") return null;
    return <CopyLinkButton link={link} className={buttonClassName && `min-h-11 ${buttonClassName}`} />;
  }

  const share = async () => {
    if (sharing) return;
    setSharing(true);
    setFailed(false);
    try {
      await navigator.share(data);
    } catch (error) {
      if (!(error instanceof DOMException && SILENT_ERRORS.includes(error.name))) setFailed(true);
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="flex flex-col items-stretch gap-1">
      <button type="button" onClick={share} className={`btn min-h-11 gap-1 ${buttonClassName ?? "btn-outline"}`}>
        {t(shareMessages, "share")}
      </button>
      {failed && (
        <span role="alert" className="text-xs text-error text-center">
          {t(shareMessages, "shareFailed")}
        </span>
      )}
    </div>
  );
}
