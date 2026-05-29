import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { formatSessionWhen, getSession } from "../lib/sessions";
import PublicGameView from "../features/game/PublicGameView";

export default function PastGame() {
  const { id = "" } = useParams();
  const { data: s, isLoading, error } = useQuery({
    queryKey: ["session", id],
    queryFn: () => getSession(id),
    enabled: !!id,
  });

  if (isLoading) return <span className="loading loading-spinner" />;
  if (error || !s) return <p>Session not found.</p>;

  return (
    <div className="space-y-6">
      <section className="card bg-base-100 shadow">
        <div className="card-body">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h1 className="card-title">{s.title}</h1>
              <p className="text-sm opacity-60">
                {formatSessionWhen(s.date, s.endDate, "Date TBA")} · {s.location || "Location TBA"}
              </p>
            </div>
            <Link to="/" className="btn btn-ghost btn-sm shrink-0">← Back</Link>
          </div>
        </div>
      </section>

      <PublicGameView session={s} showHowItWorks={false} />
    </div>
  );
}
