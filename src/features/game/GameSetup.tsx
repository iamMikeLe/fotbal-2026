import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createTeam, resetSessionGame, setSessionMode } from "../../lib/game";
import {
  DEFAULT_TEAM_COLORS_2,
  DEFAULT_TEAM_COLORS_3,
  DEFAULT_TEAM_NAMES_2,
  DEFAULT_TEAM_NAMES_3,
} from "./helpers";
import type { GameMode, Session } from "../../types";

type Props = { session: Session };

export default function GameSetup({ session }: Props) {
  const qc = useQueryClient();
  const [resetOpen, setResetOpen] = useState(false);

  const setup = useMutation({
    mutationFn: async (mode: GameMode) => {
      await setSessionMode(session.documentId, mode);
      const names = mode === "two_teams" ? DEFAULT_TEAM_NAMES_2 : DEFAULT_TEAM_NAMES_3;
      const colors = mode === "two_teams" ? DEFAULT_TEAM_COLORS_2 : DEFAULT_TEAM_COLORS_3;
      for (let i = 0; i < names.length; i++) {
        await createTeam({
          sessionDocumentId: session.documentId,
          name: names[i],
          color: colors[i],
        });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", session.documentId] }),
  });

  const reset = useMutation({
    mutationFn: () => resetSessionGame(session),
    onSuccess: () => {
      setResetOpen(false);
      qc.invalidateQueries({ queryKey: ["session", session.documentId] });
    },
  });

  // Mode already chosen → show current mode + a "Start over" escape hatch.
  if (session.mode) {
    const label = session.mode === "two_teams" ? "2 teams" : "3 teams (rotation)";
    const rounds = session.rounds?.length ?? 0;
    const goals = session.goals?.length ?? 0;
    return (
      <>
        <section className="card bg-base-100 shadow">
          <div className="card-body flex-row items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="card-title text-base">Game mode: {label}</h2>
              <p className="text-xs opacity-60">
                Picked the wrong format? Start over wipes teams, rounds and goals.
              </p>
            </div>
            <button
              className="btn btn-sm btn-outline btn-error shrink-0"
              onClick={() => setResetOpen(true)}
              disabled={reset.isPending}
            >
              Start over
            </button>
          </div>
        </section>

        {resetOpen && (
          <dialog open className="modal modal-bottom sm:modal-middle">
            <div className="modal-box">
              <h3 className="font-bold text-lg">Start over?</h3>
              <p className="py-2 text-sm">
                This deletes <b>{session.teams?.length ?? 0}</b> team(s),{" "}
                <b>{rounds}</b> round(s) and <b>{goals}</b> goal(s) for this session.
                Players and payments are kept. This cannot be undone.
              </p>
              <div className="modal-action">
                <button
                  className="btn btn-ghost"
                  onClick={() => setResetOpen(false)}
                  disabled={reset.isPending}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-error"
                  onClick={() => reset.mutate()}
                  disabled={reset.isPending}
                >
                  {reset.isPending && (
                    <span className="loading loading-spinner loading-sm" />
                  )}
                  Yes, start over
                </button>
              </div>
            </div>
          </dialog>
        )}
      </>
    );
  }

  return (
    <section className="card bg-base-100 shadow">
      <div className="card-body">
        <h2 className="card-title">Game setup</h2>
        <p className="text-sm opacity-70">
          Pick a format. You can then drag players into teams and track goals.
        </p>
        <div className="flex flex-col sm:flex-row gap-2 mt-2">
          <button
            className="btn btn-primary flex-1"
            disabled={setup.isPending}
            onClick={() => setup.mutate("two_teams")}
          >
            {setup.isPending && setup.variables === "two_teams" && (
              <span className="loading loading-spinner loading-sm" />
            )}
            2 teams
          </button>
          <button
            className="btn btn-primary flex-1"
            disabled={setup.isPending}
            onClick={() => setup.mutate("three_teams")}
          >
            {setup.isPending && setup.variables === "three_teams" && (
              <span className="loading loading-spinner loading-sm" />
            )}
            3 teams (rotation)
          </button>
        </div>
      </div>
    </section>
  );
}
