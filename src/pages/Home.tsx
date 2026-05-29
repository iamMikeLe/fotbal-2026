import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { formatSessionWhen, listSessions } from "../lib/sessions";
import type { Session } from "../types";

// Sort newest first by date (fallback to createdAt when date is missing).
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

  // Hide sessions that never had a game configured (no mode / no teams).
  const sorted = sessions
    .filter((s) => s.mode && (s.teams?.length ?? 0) > 0)
    .sort(sortByDateDesc);

  return (
    <div className="space-y-6">
      <section className="card bg-base-100 shadow">
        <div className="card-body">
          <h1 className="card-title">Past games</h1>
          <p className="text-sm opacity-70">
            Browse previous soccer sessions and their results.
          </p>
        </div>
      </section>

      {isLoading ? (
        <span className="loading loading-spinner" />
      ) : sorted.length === 0 ? (
        <p className="opacity-60">No sessions yet.</p>
      ) : (
        <ul className="space-y-2">
          {sorted.map((s) => (
            <li key={s.documentId} className="card bg-base-100 shadow-sm">
              <Link
                to={`/past/${s.documentId}`}
                className="card-body p-4 flex-row items-center justify-between gap-3 hover:bg-base-200 rounded-2xl"
              >
                <div className="min-w-0">
                  <div className="font-medium truncate">{s.title}</div>
                  <div className="text-xs opacity-60 truncate">
                    {formatSessionWhen(s.date, s.endDate)}
                    {s.location ? ` · ${s.location}` : ""}
                  </div>
                </div>
                <span className="opacity-50 shrink-0">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
