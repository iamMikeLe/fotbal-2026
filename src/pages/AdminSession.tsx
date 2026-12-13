import { useRef, useState } from "react";
import { adminSession } from "../i18n/adminSession";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createSession,
  formatSessionWhen,
  getSession,
  isPastGame,
  localToISO,
  nextWeekInput,
  updateSession,
  uploadFile,
} from "../lib/sessions";
import { deletePlayer, setPlayerPaid } from "../lib/players";
import { apiErrorMessage, isNotFound } from "../lib/api";
import type { Session } from "../types";
import { common } from "../i18n/common";
import ErrorState from "../components/ErrorState";
import { useDocumentTitle } from "../lib/useDocumentTitle";
import { titles } from "../i18n/titles";
import { useI18n } from "../lib/useI18n";
import CopyLinkButton from "../components/CopyLinkButton";
import ShareButton from "../components/ShareButton";
import SessionDetailsForm, { type DetailsSave } from "../components/admin-session/SessionDetailsForm";
import AfterGameForm, { type AfterGameSave } from "../components/admin-session/AfterGameForm";
import AddPlayerForm from "../components/admin-session/AddPlayerForm";
import PlayerList from "../components/admin-session/PlayerList";
import ConfirmDialog from "../components/ConfirmDialog";
import { useUnsavedChangesGuard } from "../components/admin-session/useUnsavedChangesGuard";

function hasSessionStarted(date?: string | null) {
  return !!date && new Date(date).getTime() <= Date.now();
}

export default function AdminSession() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { t, language } = useI18n();
  const { data: s, isLoading, error, refetch } = useQuery({
    queryKey: ["session", id],
    queryFn: () => getSession(id),
    enabled: !!id,
  });
  useDocumentTitle(s?.title?.trim() || (isNotFound(error) ? t(common, "gameNotFound") : t(titles, "game")));

  const [detailsDirty, setDetailsDirty] = useState(false);
  const [afterGameDirty, setAfterGameDirty] = useState(false);
  const guard = useUnsavedChangesGuard(detailsDirty || afterGameDirty);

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
    ...reportFailure(t(adminSession, "updateFailed")),
  });

  // Set at once on click: isPending only updates after a render, so a double click in one tick would pass it.
  const creatingNext = useRef(false);
  const createNext = useMutation({
    mutationFn: (source: Session) => createSession(nextWeekInput(source)),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["sessions"] });
      navigate(`/admin/s/${created.documentId}`);
    },
    onSettled: () => { creatingNext.current = false; },
    ...reportFailure(t(adminSession, "createNextFailed")),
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
        // Only sent when changed, so saving other details works on a server without the field.
        ...(details.price !== (s?.price ?? null) && { price: details.price }),
        paymentQr,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
    ...reportFailure(t(adminSession, "saveDetailsFailed")),
  });

  const saveAfterGame = useMutation({
    mutationFn: (values: AfterGameSave) =>
      updateSession(id, {
        fullVideoUrl: values.fullVideoUrl || null,
        description: values.description || null,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
    ...reportFailure(t(adminSession, "saveAfterGameFailed")),
  });

  const removePlayer = useMutation({
    mutationFn: (pid: string) => deletePlayer(pid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
    ...reportFailure(t(adminSession, "removeFailed"), setPlayerError),
  });

  const togglePaid = useMutation({
    mutationFn: (v: { pid: string; paid: boolean }) => setPlayerPaid(v.pid, v.paid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
    ...reportFailure(t(adminSession, "paymentFailed"), setPlayerError),
  });

  if (isLoading) return <span className="loading loading-spinner" />;
  if (!s) {
    return isNotFound(error)
      ? <ErrorState message={t(common, "gameNotFound")} />
      : <ErrorState message={t(common, "loadFailed")} onRetry={() => refetch()} />;
  }

  const players = s.players ?? [];
  const link = `${window.location.origin}/s/${s.documentId}`;
  // A closed session with no date counts as past, so its recap stays editable.
  const showAfterGame = hasSessionStarted(s.date) || isPastGame(s);

  return (
    <div className="space-y-6">
      <section className="card bg-base-100 shadow">
        <div className="card-body">
          <label className="flex items-center gap-3 cursor-pointer w-fit">
            <input
              type="checkbox"
              role="switch"
              className="toggle toggle-success text-base-content"
              checked={s.isOpen}
              disabled={toggleOpen.isPending}
              onChange={() => toggleOpen.mutate()}
            />
            <span className="font-medium">
              {t(adminSession, "openSwitch")}:{" "}
              {s.isOpen ? t(adminSession, "openSwitchOpen") : t(adminSession, "openSwitchClosed")}
            </span>
          </label>
          <div className="min-w-0">
            <h1 className="card-title">{s.title}</h1>
            <p className="text-sm text-base-content/70">
              <span className="font-display text-base">
                {formatSessionWhen(s.date, s.endDate, t(adminSession, "noDate"), language)}
              </span>{" "}
              · {s.location || t(adminSession, "noLocation")}
            </p>
            <p className="text-xs text-base-content/70 break-all mt-1">{link}</p>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <CopyLinkButton link={link} />
            <ShareButton session={s} link={link} fallback="none" />
            <button type="button" className="btn btn-outline btn-sm min-h-11"
              disabled={createNext.isPending}
              onClick={() => guard.runOrAsk(() => {
                if (creatingNext.current) return;
                creatingNext.current = true;
                createNext.mutate(s);
              })}>
              {t(adminSession, createNext.isPending ? "creatingNext" : "createNext")}
            </button>
          </div>
        </div>
      </section>

      {actionError && <div role="alert" className="alert alert-error py-2 text-sm">{actionError}</div>}

      <SessionDetailsForm
        key={`details-${s.documentId}`}
        session={s}
        isSaving={saveDetails.isPending}
        onSave={(values, onSaved) => saveDetails.mutate(values, { onSuccess: onSaved })}
        onDirtyChange={setDetailsDirty}
      />

      {showAfterGame && (
        <AfterGameForm
          key={`after-game-${s.documentId}`}
          session={s}
          isSaving={saveAfterGame.isPending}
          onSave={(values) => saveAfterGame.mutate(values)}
          onDirtyChange={setAfterGameDirty}
        />
      )}

      {playerError && <div role="alert" className="alert alert-error py-2 text-sm">{playerError}</div>}

      <AddPlayerForm key={`add-player-${s.documentId}`} session={s} />

      <PlayerList
        players={players}
        capacity={s.capacity}
        isTogglingPaid={togglePaid.isPending}
        onTogglePaid={(pid, paid) => togglePaid.mutate({ pid, paid })}
        onRemove={(pid) => removePlayer.mutate(pid)}
      />

      <ConfirmDialog
        open={guard.isAsking}
        title={t(adminSession, "leaveTitle")}
        message={t(adminSession, "leaveMessage")}
        confirmLabel={t(adminSession, "leave")}
        cancelLabel={t(adminSession, "stay")}
        onConfirm={guard.leave}
        onCancel={guard.stay}
      />
    </div>
  );
}
