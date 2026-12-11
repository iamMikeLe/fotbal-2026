import { useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cancelPlayer, markPlayerPaid, registerPlayer, reregisterPlayer } from "../lib/players";
import { getSession, isSessionPast } from "../lib/sessions";
import { useI18n } from "../lib/useI18n";
import { sessionMessages, type SessionKey } from "../i18n/session";
import SessionHeader, { type SessionState } from "../components/public-session/SessionHeader";
import PaymentInfoCard from "../components/PaymentInfoCard";
import RegisterForm from "../components/public-session/RegisterForm";
import PlayerLists, { type PlayerRef } from "../components/public-session/PlayerLists";
import PhoneConfirmDialog from "../components/public-session/PhoneConfirmDialog";

export default function PublicSession() {
  const { id = "" } = useParams();
  const { t } = useI18n();
  const m = (key: SessionKey) => t(sessionMessages, key);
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
    onSuccess: () => { refresh(); },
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
  if (error || !s) return <p>{m("notFound")}</p>;

  const over = isSessionPast(s);
  const state: SessionState = over ? "over" : !s.isOpen ? "closed" : full ? "full" : "open";
  const canRegister = state === "open";
  const paymentCard = (
    <PaymentInfoCard
      session={s}
      title={m(over ? "paymentTitle" : "paymentTitleBeforeGame")}
      hint={m("paymentHint")}
      collapsed={!over}
    />
  );

  return (
    <div className="space-y-6">
      <SessionHeader session={s} taken={activePlayers.length} state={state} />

      {canRegister && (
        <RegisterForm
          isFull={full}
          isDuplicate={isDuplicate}
          isPending={register.isPending}
          onRegister={register.mutateAsync}
        />
      )}

      {over && paymentCard}

      <PlayerLists
        activePlayers={activePlayers}
        canceledPlayers={canceledPlayers}
        canReregister={canRegister}
        onMarkPaid={setPayFor}
        onCancel={setCancelFor}
        onReregister={setReregisterFor}
      />

      {!over && paymentCard}

      {payFor && (
        <PhoneConfirmDialog
          title={m("payTitle")}
          description={<>
            {m("payDescriptionBefore")}
            <span className="font-medium"> {payFor.name}</span>{m("payDescriptionAfter")}
          </>}
          backLabel={m("cancelAction")}
          confirmLabel={m("confirm")}
          pendingLabel={m("confirming")}
          confirmClassName="btn-primary"
          failureMessage={m("payFailed")}
          isPending={pay.isPending}
          onConfirm={(ph) => pay.mutateAsync({ pid: payFor.documentId, ph })}
          onClose={() => setPayFor(null)}
        />
      )}

      {cancelFor && (
        <PhoneConfirmDialog
          title={m("cancelTitle")}
          description={<>
            {m("cancelDescriptionBefore")}
            <span className="font-medium"> {cancelFor.name}</span> {m("cancelDescriptionAfter")}
          </>}
          backLabel={m("back")}
          confirmLabel={m("cancelConfirm")}
          pendingLabel={m("canceling")}
          confirmClassName="btn-error"
          failureMessage={m("cancelFailed")}
          isPending={cancel.isPending}
          onConfirm={(ph) => cancel.mutateAsync({ pid: cancelFor.documentId, ph })}
          onClose={() => setCancelFor(null)}
        />
      )}

      {reregisterFor && (
        <PhoneConfirmDialog
          title={m("reregisterTitle")}
          description={<>
            {m("reregisterDescriptionBefore")}
            <span className="font-medium"> {reregisterFor.name}</span> {m("reregisterDescriptionAfter")}
          </>}
          backLabel={m("back")}
          confirmLabel={m("reregisterConfirm")}
          pendingLabel={m("confirming")}
          confirmClassName="btn-success"
          failureMessage={m("reregisterFailed")}
          isPending={reregister.isPending}
          onConfirm={(ph) => reregister.mutateAsync({ pid: reregisterFor.documentId, ph })}
          onClose={() => setReregisterFor(null)}
        />
      )}
    </div>
  );
}
