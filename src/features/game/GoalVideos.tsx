// Goal-highlight section grouped by team. Used by admin (upload-capable) and
// public read-only views via the `readOnly` flag.
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setGoalVideo } from "../../lib/game";
import { uploadFile } from "../../lib/sessions";
import { mediaUrl } from "../../lib/api";
import { goalTeamId } from "./helpers";
import type { Goal, Team } from "../../types";

type Props = {
  sessionDocumentId: string;
  teams: Team[];
  goals: Goal[];
  readOnly?: boolean;
};

export function GoalVideosByTeam({ sessionDocumentId, teams, goals, readOnly }: Props) {
  if (goals.length === 0 && readOnly) return null;
  // In the public view, hide the whole section if nothing has been uploaded yet.
  if (readOnly && !goals.some((g) => g.video?.url)) return null;
  return (
    <div>
      <h3 className="font-semibold mb-2 text-sm opacity-70">
        Goal videos
      </h3>
      <div className="space-y-2">
        {teams.map((t) => (
          <TeamVideoBlock
            key={t.documentId}
            sessionDocumentId={sessionDocumentId}
            team={t}
            goals={goals.filter((g) => goalTeamId(g) === t.documentId)}
            readOnly={!!readOnly}
          />
        ))}
      </div>
    </div>
  );
}

function TeamVideoBlock({
  sessionDocumentId, team, goals, readOnly,
}: { sessionDocumentId: string; team: Team; goals: Goal[]; readOnly: boolean }) {
  const withVideo = goals.filter((g) => g.video?.url).length;
  // Public view: skip teams with no uploaded videos.
  if (readOnly && withVideo === 0) return null;
  const sorted = [...goals].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return (
    <details open className="bg-base-200 rounded-md group">
      <summary className="flex items-center gap-2 p-3 cursor-pointer list-none">
        {team.color && (
          <span className="w-3 h-3 rounded-full"
            style={{ backgroundColor: team.color }} />
        )}
        <span className="font-medium flex-1 truncate">{team.name}</span>
        <span className="badge badge-sm badge-ghost">
          {readOnly ? `${withVideo} videos` : `${withVideo}/${goals.length}`}
        </span>
        <span className="text-xs opacity-50 transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="px-3 pb-3 space-y-3">
        {sorted.length === 0 ? (
          <p className="text-xs opacity-50 italic">No goals.</p>
        ) : (
          sorted.map((g) => (
            <GoalVideoRow
              key={g.documentId}
              goal={g}
              sessionDocumentId={sessionDocumentId}
              readOnly={readOnly}
            />
          ))
        )}
      </div>
    </details>
  );
}

function GoalVideoRow({
  goal, sessionDocumentId, readOnly,
}: { goal: Goal; sessionDocumentId: string; readOnly: boolean }) {
  const qc = useQueryClient();
  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["session", sessionDocumentId] });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const id = await uploadFile(file);
      await setGoalVideo(goal.documentId, id);
    },
    onSuccess: invalidate,
  });
  const clear = useMutation({
    mutationFn: () => setGoalVideo(goal.documentId, null),
    onSuccess: invalidate,
  });

  // Public: hide goals with no video.
  if (readOnly && !goal.video?.url) return null;

  const time = new Date(goal.createdAt).toLocaleTimeString([], {
    hour: "2-digit", minute: "2-digit",
  });

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2 text-xs opacity-70">
        <span className="font-medium">{goal.player?.name ?? "?"}</span>
        <span>·</span>
        <span className="tabular-nums">{time}</span>
      </div>
      {goal.video?.url ? (
        <video
          className="w-full rounded-md bg-black"
          src={mediaUrl(goal.video.url) ?? undefined}
          controls
          preload="metadata"
          playsInline
        />
      ) : !readOnly ? (
        <div className="text-xs italic opacity-50">No video yet.</div>
      ) : null}
      {!readOnly && (
        <div className="flex items-center gap-2">
          <label className={`btn btn-xs btn-outline ${upload.isPending ? "btn-disabled" : ""}`}>
            🎥 {goal.video?.url ? "Replace" : "Upload"}
            <input
              type="file" accept="video/*" className="hidden"
              disabled={upload.isPending}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) upload.mutate(f);
                e.target.value = "";
              }}
            />
          </label>
          {goal.video?.url && (
            <button className="btn btn-xs btn-ghost"
              disabled={clear.isPending}
              onClick={() => clear.mutate()}>
              Remove
            </button>
          )}
          {upload.isPending && (
            <span className="text-xs opacity-60">Uploading…</span>
          )}
        </div>
      )}
    </div>
  );
}
