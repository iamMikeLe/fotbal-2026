import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  formatSessionWhen,
  getSession,
  localToISO,
  updateSession,
  uploadFile,
} from "../lib/sessions";
import { deletePlayer, setPlayerPaid } from "../lib/players";
import { apiErrorMessage, mediaUrl } from "../lib/api";
import CopyLinkButton from "../components/CopyLinkButton";
import SessionDetailsForm, { type DetailsSave } from "../components/admin-session/SessionDetailsForm";
import PlayerList from "../components/admin-session/PlayerList";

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

  // Two error lines: one above the details, one next to the player list so a
  // failed Remove or Mark paid shows where the admin clicked.
  const [actionError, setActionError] = useState<string | null>(null);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const reportFailure = (fallback: string, setError = setActionError) => ({
    onMutate: () => setError(null),
    onError: (e: unknown) => setError(apiErrorMessage(e) || fallback),
  });

  const toggleOpen = useMutation({
    mutationFn: () => updateSession(id, { isOpen: !s?.isOpen }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
    ...reportFailure("Could not update the session"),
  });

  const saveDetails = useMutation({
    mutationFn: async ({ details, qr, qrCleared }: DetailsSave) => {
      let paymentQr: number | null | undefined;
      if (qr) paymentQr = await uploadFile(qr);
      else if (qrCleared) paymentQr = null;
      return updateSession(id, {
        title: details.title.trim(),
        date: localToISO(details.date),
        endDate: localToISO(details.endDate),
        location: details.location.trim() || null,
        capacity: details.capacity,
        paymentInfo: details.paymentInfo.trim() || null,
        paymentQr,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
    ...reportFailure("Could not save the details"),
  });

  const saveVideoUrl = useMutation({
    mutationFn: () => updateSession(id, { fullVideoUrl: videoUrl.trim() || null }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
    ...reportFailure("Could not save the video link"),
  });

  const saveDescription = useMutation({
    mutationFn: () => updateSession(id, { description: description.trim() || null }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
    ...reportFailure("Could not save the recap"),
  });

  const removePlayer = useMutation({
    mutationFn: (pid: string) => deletePlayer(pid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
    ...reportFailure("Could not remove the player", setPlayerError),
  });

  const togglePaid = useMutation({
    mutationFn: (v: { pid: string; paid: boolean }) => setPlayerPaid(v.pid, v.paid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
    ...reportFailure("Could not update the payment", setPlayerError),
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
              <CopyLinkButton link={link} />
              <button
                onClick={() => toggleOpen.mutate()}
                disabled={toggleOpen.isPending}
                className="btn btn-xs btn-outline"
              >
                {toggleOpen.isPending
                  ? s.isOpen ? "Closing…" : "Reopening…"
                  : s.isOpen ? "Close session" : "Reopen session"}
              </button>
            </div>
          </div>
          {qrSrc && (
            <img src={qrSrc} alt="Payment QR"
              className="mt-4 w-40 h-40 object-contain rounded border border-base-300" />
          )}
        </div>
      </section>

      {actionError && <div role="alert" className="alert alert-error py-2 text-sm">{actionError}</div>}

      <SessionDetailsForm
        session={s}
        isSaving={saveDetails.isPending}
        onSave={(values, onSaved) => saveDetails.mutate(values, { onSuccess: onSaved })}
      />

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

      {playerError && <div role="alert" className="alert alert-error py-2 text-sm">{playerError}</div>}

      <PlayerList
        players={players}
        capacity={s.capacity}
        isTogglingPaid={togglePaid.isPending}
        onTogglePaid={(pid, paid) => togglePaid.mutate({ pid, paid })}
        onRemove={(pid) => removePlayer.mutate(pid)}
      />
    </div>
  );
}
