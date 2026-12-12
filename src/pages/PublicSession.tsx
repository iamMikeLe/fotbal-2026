import { useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cancelPlayer, markPlayerPaid, registerPlayer, reregisterPlayer } from "../lib/players";
import { downloadSessionIcs } from "../lib/calendar";
import { forgetPlayer, readRememberedPlayer, rememberPlayer } from "../lib/rememberedPlayer";
import ErrorState from "../components/ErrorState";
import { isNotFound } from "../lib/api";
import { common } from "../i18n/common";
import { getSession, isSessionPast } from "../lib/sessions";
import { useI18n } from "../lib/useI18n";
import type { Session } from "../types";
import { sessionMessages, type SessionKey } from "../i18n/session";
import SessionHeader, { type SessionState } from "../components/public-session/SessionHeader";
import PaymentInfoCard from "../components/PaymentInfoCard";
import RegisterForm from "../components/public-session/RegisterForm";
import PlayerLists, { type PlayerRef } from "../components/public-session/PlayerLists";
import PhoneConfirmDialog from "../components/public-session/PhoneConfirmDialog";

export default function PublicSession() {
  const { id = "" } = useParams();
  const { t } = useI18n();
  const text = (key: SessionKey) => t(sessionMessages, key);
  const qc = useQueryClient();
  const { data: s, isLoading, error, refetch } = useQuery({
    queryKey: ["session", id],
    queryFn: () => getSession(id),
    enabled: !!id,
  });

  const [remembered, setRemembered] = useState(readRememberedPlayer);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [payFor, setPayFor] = useState<PlayerRef | null>(null);
  const [cancelFor, setCancelFor] = useState<PlayerRef | null>(null);
  const [reregisterFor, setReregisterFor] = useState<PlayerRef | null>(null);

  const players = s?.players ?? [];
  const activePlayers = players.filter((p) => !p.canceled);
  const canceledPlayers = players.filter((p) => p.canceled);
  const full = s ? activePlayers.length >= s.capacity : false;
  const isDuplicate = (n: string) =>
    activePlayers.some((p) => p.name.trim().toLowerCase() === n.trim().toLowerCase());

  const phoneFor = (player: PlayerRef) =>
    remembered?.playerIds.includes(player.documentId)
      ? remembered.phone
      : undefined;

  const refresh = () => qc.invalidateQueries({ queryKey: ["session", id] });

  const register = useMutation({
    mutationFn: (input: { name: string; phone: string }) => registerPlayer(id, input),
    onSuccess: refresh, // returning the refetch lets callers wait for the fresh roster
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
  if (error || !s) {
    return isNotFound(error)
      ? <ErrorState message={t(common, "gameNotFound")} />
      : <ErrorState message={t(common, "loadFailed")} onRetry={() => refetch()} />;
  }

  const over = isSessionPast(s);
  const state: SessionState = over ? "over" : !s.isOpen ? "closed" : full ? "full" : "open";
  const canRegister = state === "open";
  const paymentCard = (
    <PaymentInfoCard
      session={s}
      title={text(over ? "paymentTitle" : "paymentTitleBeforeGame")}
      hint={text("paymentHint")}
      collapsed={!over}
    />
  );

  return (
    <div className={`space-y-6 ${canRegister ? "pb-24" : ""}`}>
      <SessionHeader session={s} taken={activePlayers.length} state={state} />

      {over && paymentCard}

      {remembered && (
        <p className="flex flex-wrap items-center gap-x-2 text-sm">
          <span>{text("savedOnDevice")} <span className="font-medium">{remembered.name}</span></span>
          <button type="button" className="link min-h-11"
            onClick={() => { forgetPlayer(); setRemembered(null); }}>
            {text("notYou")}
          </button>
        </p>
      )}

      <PlayerLists
        myPlayerIds={remembered?.playerIds}
        activePlayers={activePlayers}
        canceledPlayers={canceledPlayers}
        canReregister={canRegister}
        onMarkPaid={setPayFor}
        onCancel={setCancelFor}
        onReregister={setReregisterFor}
      />

      {!over && paymentCard}

      {canRegister && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-base-300 bg-base-100 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-3xl">
            <button type="button" className="btn btn-primary w-full"
              onClick={() => setRegisterOpen(true)}>
              {text("register")}
            </button>
          </div>
        </div>
      )}

      {registerOpen && (
        <RegisterForm
          isFull={full}
          isDuplicate={isDuplicate}
          isPending={register.isPending}
          initialPlayer={remembered ?? undefined}
          onRegister={async (input) => {
            const created = await register.mutateAsync(input);
            setRemembered(rememberPlayer({ name: input.name.trim(), phone: input.phone.trim() }, created.documentId));
            // The roster is refetched by now; the number is the one the list shows.
            const fresh = qc.getQueryData<Session>(["session", id])?.players ?? [];
            const active = fresh.filter((p) => !p.canceled);
            const position = active.findIndex((p) => p.documentId === created.documentId);
            return { place: position >= 0 ? position + 1 : active.length };
          }}
          onAddToCalendar={s.date ? () => downloadSessionIcs(s, `${window.location.origin}/s/${s.documentId}`) : undefined}
          onClose={() => setRegisterOpen(false)}
        />
      )}

      {payFor && (
        <PhoneConfirmDialog
          title={text("payTitle")}
          description={<>
            {text("payDescriptionBefore")}
            <span className="font-medium"> {payFor.name}</span>{text("payDescriptionAfter")}
          </>}
          backLabel={text("cancelAction")}
          confirmLabel={text("confirm")}
          pendingLabel={text("confirming")}
          confirmClassName="btn-primary"
          failureMessage={text("payFailed")}
          isPending={pay.isPending}
          initialPhone={phoneFor(payFor)}
          onConfirm={(ph) => pay.mutateAsync({ pid: payFor.documentId, ph })}
          onClose={() => setPayFor(null)}
        />
      )}

      {cancelFor && (
        <PhoneConfirmDialog
          title={text("cancelTitle")}
          description={<>
            {text("cancelDescriptionBefore")}
            <span className="font-medium"> {cancelFor.name}</span> {text("cancelDescriptionAfter")}
          </>}
          backLabel={text("back")}
          confirmLabel={text("cancelConfirm")}
          pendingLabel={text("canceling")}
          confirmClassName="btn-error"
          failureMessage={text("cancelFailed")}
          isPending={cancel.isPending}
          initialPhone={phoneFor(cancelFor)}
          onConfirm={(ph) => cancel.mutateAsync({ pid: cancelFor.documentId, ph })}
          onClose={() => setCancelFor(null)}
        />
      )}

      {reregisterFor && (
        <PhoneConfirmDialog
          title={text("reregisterTitle")}
          description={<>
            {text("reregisterDescriptionBefore")}
            <span className="font-medium"> {reregisterFor.name}</span> {text("reregisterDescriptionAfter")}
          </>}
          backLabel={text("back")}
          confirmLabel={text("reregisterConfirm")}
          pendingLabel={text("confirming")}
          confirmClassName="btn-success"
          failureMessage={text("reregisterFailed")}
          isPending={reregister.isPending}
          initialPhone={phoneFor(reregisterFor)}
          onConfirm={(ph) => reregister.mutateAsync({ pid: reregisterFor.documentId, ph })}
          onClose={() => setReregisterFor(null)}
        />
      )}
    </div>
  );
}
