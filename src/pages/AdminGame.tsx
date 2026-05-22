import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getSession } from "../lib/sessions";
import TeamBoard from "../features/game/TeamBoard";
import LiveGame2 from "../features/game/LiveGame2";
import LiveGame3 from "../features/game/LiveGame3";

// Focused game view: teams + live scoring, without registration/payment clutter.
export default function AdminGame() {
  const { id = "" } = useParams();
  const { data: s, isLoading } = useQuery({
    queryKey: ["session", id],
    queryFn: () => getSession(id),
    enabled: !!id,
  });

  if (isLoading) return <span className="loading loading-spinner" />;
  if (!s) return <p>Not found.</p>;

  if (!s.mode) {
    return (
      <div className="space-y-4">
        <Link to={`/admin/s/${s.documentId}`} className="link link-hover text-sm opacity-60">
          ← Back to session
        </Link>
        <div className="alert alert-warning">
          Pick a game mode on the session page before opening the game view.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          to={`/admin/s/${s.documentId}`}
          className="link link-hover text-sm opacity-60"
        >
          ← Back to session
        </Link>
        <span className="text-sm opacity-60 truncate">{s.title}</span>
      </div>

      {s.mode === "two_teams" && <LiveGame2 session={s} />}
      {s.mode === "three_teams" && <LiveGame3 session={s} />}
      <TeamBoard session={s} />
    </div>
  );
}
