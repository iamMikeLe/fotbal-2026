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

// Opens the phone's share sheet with the game and its link. Where the browser
// can't share (most desktops), it shows the copy-link button instead.
export default function ShareButton({
  session,
  link,
  buttonClassName = "btn-outline",
}: {
  session: Session;
  link: string;
  buttonClassName?: string;
}) {
  const { t, language } = useI18n();
  const [failed, setFailed] = useState(false);

  const left = session.capacity - paidCounts(session).total;
  const spots =
    left > 0 ? t(shareMessages, spotsKey(left, language)).replace("{count}", String(left)) : t(shareMessages, "noSpotsLeft");
  const when = formatSessionWhen(session.date, session.endDate, t(shareMessages, "dateTba"), language);
  const data: ShareData = { title: session.title, text: `${session.title} ${when}, ${spots}`, url: link };

  if (typeof navigator.share !== "function" || navigator.canShare?.(data) === false) {
    return <CopyLinkButton link={link} />;
  }

  const share = async () => {
    setFailed(false);
    try {
      await navigator.share(data);
    } catch (error) {
      // The user closing the share sheet is not a failure.
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    }
  };

  return (
    <div className="flex flex-col items-stretch gap-1">
      <button type="button" onClick={share} className={`btn min-h-11 gap-1 ${buttonClassName}`}>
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
