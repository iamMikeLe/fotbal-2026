import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { formatSessionWhen, isUrlLike, listSessions, paidCounts, splitGames } from "../lib/sessions";
import SpotStrip from "../components/SpotStrip";
import ErrorState from "../components/ErrorState";
import { common } from "../i18n/common";
import { homeMessages } from "../i18n/home";
import { useDocumentTitle } from "../lib/useDocumentTitle";
import { useI18n } from "../lib/useI18n";
import type { Language } from "../lib/useI18n";
import type { Session } from "../types";

function LocationLink({ location, className }: { location: string; className?: string }) {
  if (!isUrlLike(location)) return <span className={className}>{location}</span>;
  const href = /^https?:\/\//i.test(location) ? location : `https://${location}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`relative z-10 inline-flex min-h-11 items-center underline underline-offset-2 hover:opacity-80 ${className ?? ""}`}
    >
      {location}
    </a>
  );
}

export default function Home() {
  const { t } = useI18n();
  useDocumentTitle();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["sessions"],
    queryFn: listSessions,
  });

  const { upcoming: active, past } = splitGames(data ?? []);

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  if (!data) return <ErrorState message={t(common, "loadFailed")} onRetry={() => refetch()} />;

  return (
    <div className="space-y-10">
      {active.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest opacity-50 px-1">
            {t(homeMessages, "nextGame")}
          </h2>
          {active.map((s) => (
            <ActiveCard key={s.documentId} session={s} />
          ))}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-widest opacity-50 px-1">
          {t(homeMessages, "pastGames")}
        </h2>
        {past.length === 0 ? (
          <p className="opacity-60 text-sm px-1">{t(homeMessages, "noPastGames")}</p>
        ) : (
          <ul className="space-y-2">
            {past.map((s) => (
              <PastRow key={s.documentId} session={s} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function placesLeftKey(count: number, language: Language) {
  const category = new Intl.PluralRules(language).select(count);
  return category === "one" ? "placesLeftOne" : category === "few" ? "placesLeftFew" : "placesLeftMany";
}

// The title link is stretched over the whole card, so the card opens like any link
// (keyboard, long-press, new tab) while the map link inside stays a separate link.
function ActiveCard({ session: s }: { session: Session }) {
  const { t, language } = useI18n();
  // Canceled and queued players don't hold a place - must match PublicSession's count.
  const players = (s.players ?? []).filter((p) => !p.canceled && !p.waitlisted);
  const full = players.length >= s.capacity;
  const closed = !s.isOpen;
  const left = s.capacity - players.length;

  return (
    <article className="card relative bg-primary text-primary-content shadow-xl hover:brightness-110 active:scale-[0.99] transition-all">
      <div className="card-body p-5 gap-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl font-bold leading-tight">
            <Link
              to={`/s/${s.documentId}`}
              className="outline-none after:absolute after:inset-0 after:rounded-box focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-base-content"
            >
              {s.title}
            </Link>
          </h2>
          <span
            className={`badge badge-lg shrink-0 font-semibold border-0 ${
              closed || full
                ? "bg-error text-error-content"
                : "bg-white/25 text-primary-content"
            }`}
          >
            {t(homeMessages, closed ? "badgeClosed" : full ? "badgeFull" : "badgeOpen")}
          </span>
        </div>

        <div className="space-y-1.5 text-sm">
          {s.date && (
            <div className="flex items-center gap-2">
              <span aria-hidden="true">📅</span>
              <span className="font-display text-lg font-semibold">
                {formatSessionWhen(s.date, s.endDate, t(homeMessages, "dateTba"), language)}
              </span>
            </div>
          )}
          {s.location && (
            <div className="flex items-center gap-2">
              <span aria-hidden="true">📍</span>
              <LocationLink location={s.location} />
            </div>
          )}
        </div>

        <div className="space-y-2 rounded-box bg-base-100 p-3 text-base-content">
          <SpotStrip taken={players.length} capacity={s.capacity} />
          <div className="flex items-center justify-between text-sm font-medium">
            <span className="font-display text-lg">
              {players.length} / {s.capacity} {t(homeMessages, "registered")}
            </span>
            {!full && !closed && (
              <span className="font-display text-lg">
                {t(homeMessages, placesLeftKey(left, language)).replace("{count}", String(left))}
              </span>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <span className="btn bg-white/20 border-0 text-primary-content font-semibold min-h-11">
            {t(homeMessages, full || closed ? "viewSession" : "registerNow")} →
          </span>
        </div>
      </div>
    </article>
  );
}

function PastRow({ session: s }: { session: Session }) {
  const { t, language } = useI18n();
  const { paid: paidCount, total } = paidCounts(s);

  return (
    <li>
      <Link
        to={`/past/${s.documentId}`}
        className="card bg-base-100 shadow-sm hover:bg-base-200 active:scale-[0.99] transition-all block"
      >
        <div className="card-body p-4 flex-row items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="font-semibold truncate">{s.title}</div>
            <div className="text-xs opacity-60 truncate mt-0.5">
              <span className="font-display">
                {formatSessionWhen(s.date, s.endDate, t(homeMessages, "dateTba"), language)}
              </span>
              {s.location ? ` · ${s.location}` : ""}
            </div>
            {(s.fullVideoUrl || total > 0) && (
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                {s.fullVideoUrl && (
                  <span className="badge badge-xs badge-ghost gap-1">
                    ▶ {t(homeMessages, "video")}
                  </span>
                )}
                {total > 0 && (
                  <span className="badge badge-xs badge-ghost font-display">
                    {t(homeMessages, "paid").replace("{paid}", String(paidCount)).replace("{total}", String(total))}
                  </span>
                )}
              </div>
            )}
          </div>
          <span className="opacity-40 shrink-0 text-lg">›</span>
        </div>
      </Link>
    </li>
  );
}
