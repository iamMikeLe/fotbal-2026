import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteSession, listSessions, splitGames } from "../lib/sessions";
import { apiErrorMessage } from "../lib/api";
import { useDocumentTitle } from "../lib/useDocumentTitle";
import { titles } from "../i18n/titles";
import { useI18n } from "../lib/useI18n";
import { dashboardMessages } from "../i18n/dashboard";
import ConfirmDialog from "../components/ConfirmDialog";
import CreateSessionForm from "../components/admin-dashboard/CreateSessionForm";
import SessionRow from "../components/admin-dashboard/SessionRow";
import type { Session } from "../types";

export default function AdminDashboard() {
  const { t } = useI18n();
  useDocumentTitle(t(titles, "sessions"));
  const queryClient = useQueryClient();
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["sessions"],
    queryFn: listSessions,
  });
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<Session | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const remove = useMutation({
    mutationFn: (documentId: string) => deleteSession(documentId),
    onMutate: () => setDeleteError(null),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["sessions"] }),
    onError: (e: unknown) => setDeleteError(apiErrorMessage(e) || t(dashboardMessages, "deleteFailed")),
    onSettled: () => setToDelete(null),
  });

  const { upcoming, past } = splitGames(sessions);
  const groups = [
    { key: "upcoming" as const, sessions: upcoming },
    { key: "past" as const, sessions: past },
  ].filter((group) => group.sessions.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl">{t(dashboardMessages, "sessions")}</h1>
        {!showForm && (
          <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
            {t(dashboardMessages, "newSession")}
          </button>
        )}
      </div>

      {showForm && <CreateSessionForm sessions={sessions} onDone={() => setShowForm(false)} />}

      {deleteError && <div role="alert" className="alert alert-error py-2 text-sm">{deleteError}</div>}
      {isLoading ? (
        <span className="loading loading-spinner" />
      ) : sessions.length === 0 ? (
        <p>{t(dashboardMessages, "noSessions")}</p>
      ) : (
        groups.map((group) => (
          <section key={group.key} aria-labelledby={`${group.key}-heading`}>
            <h2 id={`${group.key}-heading`} className="mb-2 text-lg font-semibold">
              {t(dashboardMessages, group.key)}
            </h2>
            <ul className="space-y-2">
              {group.sessions.map((s) => (
                <SessionRow
                  key={s.documentId}
                  session={s}
                  link={`${window.location.origin}/s/${s.documentId}`}
                  onDelete={setToDelete}
                />
              ))}
            </ul>
          </section>
        ))
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={t(dashboardMessages, "deleteSession")}
        message={t(dashboardMessages, "deleteMessage").replace("{title}", () => toDelete?.title ?? "")}
        confirmLabel={t(dashboardMessages, "delete")}
        cancelLabel={t(dashboardMessages, "cancel")}
        isPending={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete.documentId)}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
