import { downloadSessionIcs, isInAppBrowser } from "../../lib/calendar";
import { formatSessionWhen, isUrlLike } from "../../lib/sessions";
import { useI18n } from "../../lib/useI18n";
import { sessionMessages } from "../../i18n/session";
import SpotStrip from "../SpotStrip";
import type { Session } from "../../types";

export type SessionState = "open" | "full" | "closed" | "over";

const badgeKey = { closed: "badgeClosed", full: "badgeFull", over: "badgeOver" } as const;
const sentenceKey = { closed: "stateClosed", full: "stateFull", over: "stateOver" } as const;

function mapUrl(location: string): string {
  return /^https?:\/\//i.test(location) ? location : `https://${location}`;
}

// The top of the sign-up page: when, where, whether there is still a place, and
// what to do when there is not.
export default function SessionHeader({
  session: s,
  taken,
  state,
}: {
  session: Session;
  taken: number;
  state: SessionState;
}) {
  const { t, language } = useI18n();
  const location = s.location?.trim() ?? "";
  const isMapLink = location !== "" && isUrlLike(location);

  return (
    <section className="card bg-neutral text-neutral-content shadow">
      <div className="card-body gap-3 p-4 sm:p-6">
        <h1 className="card-title text-2xl">{s.title}</h1>
        <p className="font-display text-3xl font-semibold leading-tight">
          {formatSessionWhen(s.date, s.endDate, t(sessionMessages, "dateTba"), language)}
        </p>
        <p className="flex flex-wrap items-center gap-x-3">
          {!isMapLink && <span className="break-words">{location || t(sessionMessages, "locationTba")}</span>}
          {isMapLink && (
            <a
              href={mapUrl(location)}
              target="_blank"
              rel="noreferrer"
              className="link inline-flex min-h-11 items-center font-medium"
            >
              📍 {t(sessionMessages, "map")}
            </a>
          )}
        </p>

        <div className="flex items-baseline gap-2">
          <span className="font-display text-3xl font-semibold">{taken}</span>
          <span>
            / {s.capacity} {t(sessionMessages, "registered")}
          </span>
          {state !== "open" && (
            <span className="badge badge-error">{t(sessionMessages, badgeKey[state])}</span>
          )}
        </div>
        <SpotStrip taken={taken} capacity={s.capacity} />

        {state !== "open" && (
          <p role="status" className="rounded-box bg-neutral-content p-3 font-medium text-neutral">
            {t(sessionMessages, sentenceKey[state])}
          </p>
        )}

        {s.date && state !== "over" && (
          <div>
            <button
              type="button"
              onClick={() => downloadSessionIcs(s, `${window.location.origin}/s/${s.documentId}`)}
              className="btn min-h-11 btn-outline border-neutral-content text-neutral-content gap-1"
            >
              📅 {t(sessionMessages, "addToCalendar")}
            </button>
            {isInAppBrowser() && (
              <p className="mt-1 text-sm">{t(sessionMessages, "inAppBrowserNote")}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
