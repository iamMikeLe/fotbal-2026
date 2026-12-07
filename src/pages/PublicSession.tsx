import { useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { downloadSessionIcs, formatSessionWhen, getSession, registerPlayer, markPlayerPaid, cancelPlayer, reregisterPlayer, isInAppBrowser } from "../lib/sessions";
import PublicGameView from "../features/game/PublicGameView";
import PaymentInfoCard from "../components/PaymentInfoCard";
import RegisterForm from "../components/public-session/RegisterForm";
import PlayerLists from "../components/public-session/PlayerLists";
import PhoneConfirmDialog from "../components/public-session/PhoneConfirmDialog";

type PlayerRef = { documentId: string; name: string };

export default function PublicSession() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const { data: s, isLoading, error } = useQuery({
    queryKey: ["session", id],
    queryFn: () => getSession(id),
    enabled: !!id,
  });

  const [payFor, setPayFor] = useState<PlayerRef | null>(null);
  const [cancelFor, setCancelFor] = useState<PlayerRef | null>(null);
  const [reregisterFor, setReregisterFor] = useState<PlayerRef | null>(null);

  const players = s?.players ?? [];
  const activePlayers = players.filter((p) => !p.canceled);
  const canceledPlayers = players.filter((p) => p.canceled);
  const full = s ? activePlayers.length >= s.capacity : false;
  const isDuplicate = (n: string) =>
    activePlayers.some((p) => p.name.trim().toLowerCase() === n.trim().toLowerCase());

  const refresh = () => qc.invalidateQueries({ queryKey: ["session", id] });

  const register = useMutation({
    mutationFn: (input: { name: string; phone: string }) => registerPlayer(id, input),
    onSuccess: refresh,
  });

  const pay = useMutation({
    mutationFn: ({ pid, ph }: { pid: string; ph: string }) => markPlayerPaid(pid, ph),
    onSuccess: () => { setPayFor(null); refresh(); },
  });

  const cancel = useMutation({
    mutationFn: ({ pid, ph }: { pid: string; ph: string }) => cancelPlayer(pid, ph),
    onSuccess: () => { setCancelFor(null); refresh(); },
  });

  const reregister = useMutation({
    mutationFn: ({ pid, ph }: { pid: string; ph: string }) => reregisterPlayer(pid, ph),
    onSuccess: () => { setReregisterFor(null); refresh(); },
  });

  if (isLoading) return <span className="loading loading-spinner" />;
  if (error || !s) return <p>Session not found.</p>;

  const closed = !s.isOpen;

  return (
    <div className="space-y-6">
      <section className="card bg-base-100 shadow">
        <div className="card-body">
          <h1 className="card-title">{s.title}</h1>
          <p className="text-sm opacity-60">
            {formatSessionWhen(s.date, s.endDate, "Date TBA")} · {s.location || "Location TBA"}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <span className="font-medium">{activePlayers.length}</span>
            <span className="opacity-60">/ {s.capacity} registered</span>
            {closed && <span className="badge badge-error">closed</span>}
            {!closed && full && <span className="badge badge-error">full</span>}
          </div>
          {s.date && (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => downloadSessionIcs(s, `${window.location.origin}/s/${s.documentId}`)}
                className="btn btn-sm btn-outline gap-1 self-start"
              >
                📅 Add to calendar
              </button>
              {isInAppBrowser() && (
                <p className="text-xs opacity-60 mt-1">
                  Calendar download doesn't work in the Facebook/Messenger/Instagram
                  in-app browser — tap ⋯ (or the share icon) and choose "Open in
                  browser" first.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {!closed && !full && (
        <RegisterForm
          isFull={full}
          isDuplicate={isDuplicate}
          isPending={register.isPending}
          onRegister={register.mutateAsync}
        />
      )}

      <PaymentInfoCard
        session={s}
        title="Payment info (pay after the game)"
        hint="After paying, find your name below and tap “Mark paid”. You will be asked for the phone number you registered with."
      />

      <PlayerLists
        activePlayers={activePlayers}
        canceledPlayers={canceledPlayers}
        canReregister={!closed && !full}
        onMarkPaid={setPayFor}
        onCancel={setCancelFor}
        onReregister={setReregisterFor}
      />

      <PublicGameView session={s} />

      {payFor && (
        <PhoneConfirmDialog
          title="Confirm payment"
          description={<>
            Enter the phone number you used when registering as
            <span className="font-medium"> {payFor.name}</span>. This is only
            to confirm it is really you.
          </>}
          backLabel="Cancel"
          confirmLabel="Confirm"
          pendingLabel="Confirming…"
          confirmClassName="btn-primary"
          failureMessage="Could not mark as paid"
          isPending={pay.isPending}
          onConfirm={(ph) => pay.mutateAsync({ pid: payFor.documentId, ph })}
          onClose={() => setPayFor(null)}
        />
      )}

      {cancelFor && (
        <PhoneConfirmDialog
          title="Cancel your spot?"
          description={<>
            Enter the phone number you used when registering as
            <span className="font-medium"> {cancelFor.name}</span> to confirm
            you no longer want to come. You can re-register later from the
            "Wall of Shame" list below if you change your mind.
          </>}
          backLabel="Back"
          confirmLabel="Confirm cancellation"
          pendingLabel="Canceling…"
          confirmClassName="btn-error"
          failureMessage="Could not cancel registration"
          isPending={cancel.isPending}
          onConfirm={(ph) => cancel.mutateAsync({ pid: cancelFor.documentId, ph })}
          onClose={() => setCancelFor(null)}
        />
      )}

      {reregisterFor && (
        <PhoneConfirmDialog
          title="Re-register?"
          description={<>
            Enter the phone number you originally registered with as
            <span className="font-medium"> {reregisterFor.name}</span> to
            confirm your spot again.
          </>}
          backLabel="Back"
          confirmLabel="Confirm re-registration"
          pendingLabel="Confirming…"
          confirmClassName="btn-success"
          failureMessage="Could not re-register"
          isPending={reregister.isPending}
          onConfirm={(ph) => reregister.mutateAsync({ pid: reregisterFor.documentId, ph })}
          onClose={() => setReregisterFor(null)}
        />
      )}
    </div>
  );
}
