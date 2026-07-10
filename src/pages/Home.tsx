import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { formatSessionWhen, isSessionPast, isUrlLike, listSessions } from "../lib/sessions";
import type { Session } from "../types";

function LocationLink({ location, className }: { location: string; className?: string }) {
  if (!isUrlLike(location)) return <span className={className}>{location}</span>;
  const href = /^https?:\/\//i.test(location) ? location : `https://${location}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={`underline underline-offset-2 hover:opacity-80 ${className ?? ""}`}
    >
      {location}
    </a>
  );
}

function sortByDateDesc(a: Session, b: Session): number {
  const ad = a.date ?? a.createdAt;
  const bd = b.date ?? b.createdAt;
  return bd.localeCompare(ad);
}

export default function Home() {
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["sessions"],
    queryFn: listSessions,
  });

  const active = sessions
    .filter((s) => s.isOpen && !isSessionPast(s))
    .sort(sortByDateDesc);
  const past = sessions
    .filter((s) => isSessionPast(s) || (!s.isOpen && s.mode && (s.teams?.length ?? 0) > 0))
    .sort(sortByDateDesc);

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {active.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest opacity-50 px-1">
            Next game
          </h2>
          {active.map((s) => (
            <ActiveCard key={s.documentId} session={s} />
          ))}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-widest opacity-50 px-1">
          Past games
        </h2>
        {past.length === 0 ? (
          <p className="opacity-60 text-sm px-1">No past sessions yet.</p>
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

function ActiveCard({ session: s }: { session: Session }) {
  const navigate = useNavigate();
  const players = s.players ?? [];
  const full = players.length >= s.capacity;
  const pct = Math.min((players.length / s.capacity) * 100, 100);

  return (
    <div
      onClick={() => navigate(`/s/${s.documentId}`)}
      className="card bg-primary text-primary-content shadow-xl hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer"
    >
      <div className="card-body p-5 gap-4">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-xl font-bold leading-tight">{s.title}</h2>
            <span
              className={`badge badge-lg shrink-0 font-semibold border-0 ${
                full
                  ? "bg-error text-error-content"
                  : "bg-white/25 text-primary-content"
              }`}
            >
              {full ? "Full" : "Open"}
            </span>
          </div>

          <div className="space-y-1.5 text-sm opacity-90">
            {s.date && (
              <div className="flex items-center gap-2">
                <span>📅</span>
                <span>{formatSessionWhen(s.date, s.endDate)}</span>
              </div>
            )}
            {s.location && (
              <div className="flex items-center gap-2">
                <span>📍</span>
                <LocationLink location={s.location} />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm font-medium">
              <span>
                {players.length} / {s.capacity} registered
              </span>
              {!full && (
                <span className="opacity-70">
                  {s.capacity - players.length} spots left
                </span>
              )}
            </div>
            <div className="w-full bg-white/20 rounded-full h-1.5">
              <div
                className="bg-white/80 h-1.5 rounded-full transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <span className="btn btn-sm bg-white/20 hover:bg-white/30 border-0 text-primary-content font-semibold">
              {full ? "View session" : "Register now"} →
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function PastRow({ session: s }: { session: Session }) {
  const players = s.players ?? [];
  const paidCount = players.filter((p) => p.paid).length;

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
              {formatSessionWhen(s.date, s.endDate)}
              {s.location ? ` · ${s.location}` : ""}
            </div>
            {(s.fullVideoUrl || players.length > 0) && (
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                {s.fullVideoUrl && (
                  <span className="badge badge-xs badge-ghost gap-1">
                    ▶ video
                  </span>
                )}
                {players.length > 0 && (
                  <span className="badge badge-xs badge-ghost">
                    {paidCount}/{players.length} paid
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
