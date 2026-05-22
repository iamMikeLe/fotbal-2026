import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createTeam, setSessionMode } from "../../lib/game";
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

  if (session.mode) return null;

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
