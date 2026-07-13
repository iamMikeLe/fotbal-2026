import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deletePlayer, formatSessionWhen, getSession, setPlayerPaid, updateSession } from "../lib/sessions";
import { mediaUrl } from "../lib/api";
import GameSetup from "../features/game/GameSetup";

export default function AdminSession() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const { data: s, isLoading } = useQuery({
    queryKey: ["session", id],
    queryFn: () => getSession(id),
    enabled: !!id,
  });

  // Local edit state for the YouTube/full-match URL, reset during render
  // whenever the server value changes (avoids setState-in-effect).
  const serverVideoUrl = s?.fullVideoUrl ?? "";
  const [videoUrl, setVideoUrl] = useState(serverVideoUrl);
  const [lastServerVideoUrl, setLastServerVideoUrl] = useState(serverVideoUrl);
  if (lastServerVideoUrl !== serverVideoUrl) {
    setLastServerVideoUrl(serverVideoUrl);
    setVideoUrl(serverVideoUrl);
  }

  // Same pattern for description / match recap text.
  const serverDescription = s?.description ?? "";
  const [description, setDescription] = useState(serverDescription);
  const [lastServerDescription, setLastServerDescription] = useState(serverDescription);
  if (lastServerDescription !== serverDescription) {
    setLastServerDescription(serverDescription);
    setDescription(serverDescription);
  }

  const toggleOpen = useMutation({
    mutationFn: () => updateSession(id, { isOpen: !s?.isOpen }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
  });

  const saveVideoUrl = useMutation({
    mutationFn: () => updateSession(id, { fullVideoUrl: videoUrl.trim() || null }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
  });

  const saveDescription = useMutation({
    mutationFn: () => updateSession(id, { description: description.trim() || null }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
  });

  const removePlayer = useMutation({
    mutationFn: (pid: string) => deletePlayer(pid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
  });

  const togglePaid = useMutation({
    mutationFn: (v: { pid: string; paid: boolean }) => setPlayerPaid(v.pid, v.paid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
  });

  if (isLoading) return <span className="loading loading-spinner" />;
  if (!s) return <p>Not found.</p>;

  const players = s.players ?? [];
  const link = `${window.location.origin}/s/${s.documentId}`;
  const qrSrc = mediaUrl(s.paymentQr?.url);

  return (
    <div className="space-y-6">
      <Link to="/admin" className="link link-hover text-sm opacity-60">← Back</Link>

      <section className="card bg-base-100 shadow">
        <div className="card-body">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="card-title">{s.title}</h1>
              <p className="text-sm opacity-60">
                {formatSessionWhen(s.date, s.endDate)} · {s.location || "—"}
              </p>
              <p className="text-xs opacity-40 break-all mt-1">{link}</p>
            </div>
            <div className="flex flex-col gap-2 shrink-0">
              <button
                onClick={() => navigator.clipboard.writeText(link)}
                className="btn btn-xs btn-outline"
              >Copy link</button>
              <button
                onClick={() => toggleOpen.mutate()}
                className="btn btn-xs btn-outline"
              >{s.isOpen ? "Close session" : "Reopen session"}</button>
            </div>
          </div>
          {qrSrc && (
            <img src={qrSrc} alt="Payment QR"
              className="mt-4 w-40 h-40 object-contain rounded border border-base-300" />
          )}
        </div>
      </section>

      <section className="card bg-base-100 shadow">
        <div className="card-body py-4 gap-2">
          <h2 className="font-semibold text-sm opacity-70">Full match video (YouTube)</h2>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              className="input input-bordered flex-1"
              type="url"
              placeholder="https://youtube.com/watch?v=..."
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
            />
            <button
              className="btn btn-primary"
              disabled={
                saveVideoUrl.isPending ||
                videoUrl.trim() === (s.fullVideoUrl ?? "")
              }
              onClick={() => saveVideoUrl.mutate()}
            >
              {saveVideoUrl.isPending ? "Saving…" : "Save"}
            </button>
          </div>
          {s.fullVideoUrl && (
            <a href={s.fullVideoUrl} target="_blank" rel="noopener noreferrer"
              className="link link-primary text-xs break-all">
              {s.fullVideoUrl}
            </a>
          )}
        </div>
      </section>

      <section className="card bg-base-100 shadow">
        <div className="card-body py-4 gap-2">
          <h2 className="font-semibold text-sm opacity-70">Match recap (shown on past game page)</h2>
          <textarea
            className="textarea textarea-bordered w-full min-h-28 text-sm"
            placeholder="Write a short summary of what happened in this session…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <button
            className="btn btn-primary btn-sm self-end"
            disabled={
              saveDescription.isPending ||
              description.trim() === (s.description ?? "")
            }
            onClick={() => saveDescription.mutate()}
          >
            {saveDescription.isPending ? "Saving…" : "Save recap"}
          </button>
        </div>
      </section>

      <section>
        <h2 className="font-semibold mb-3 text-lg">
          Players ({players.length}/{s.capacity})
        </h2>
        {players.length === 0 ? (
          <p className="opacity-60">Nobody registered yet.</p>
        ) : (
          <ul className="space-y-2">
            {players.map((p) => (
              <li key={p.documentId} className="card bg-base-100 shadow-sm">
                <div className="card-body p-3 flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{p.name}</div>
                    {p.phone ? (
                      <a href={`tel:${p.phone}`}
                        className="text-sm link link-primary break-all">
                        {p.phone}
                      </a>
                    ) : (
                      <span className="text-xs opacity-60">no phone</span>
                    )}
                    <div className="text-xs opacity-60 truncate">
                      {new Date(p.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                    <button
                      onClick={() => togglePaid.mutate({ pid: p.documentId, paid: !p.paid })}
                      disabled={togglePaid.isPending}
                      className={`btn btn-xs ${p.paid ? "btn-success" : "btn-outline btn-primary"}`}
                      title={p.paid ? "Mark as unpaid" : "Mark as paid"}
                    >
                      {p.paid ? "Paid" : "Mark paid"}
                    </button>
                    <button
                      onClick={() => confirm(`Remove ${p.name}?`) && removePlayer.mutate(p.documentId)}
                      className="btn btn-xs btn-outline btn-error"
                    >Remove</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <GameSetup session={s} />
      {s.mode && (
        <Link
          to={`/admin/s/${s.documentId}/game`}
          className="btn btn-primary btn-block"
        >
          Open game view →
        </Link>
      )}
    </div>
  );
}
