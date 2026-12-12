import { useEffect, useId, useState } from "react";
import { adminSession } from "../../i18n/adminSession";
import { useI18n } from "../../lib/useI18n";
import type { Session } from "../../types";

export type AfterGameSave = {
  fullVideoUrl: string;
  description: string;
};

type Props = {
  session: Session;
  isSaving: boolean;
  onSave: (values: AfterGameSave) => void;
  onDirtyChange: (dirty: boolean) => void;
};

export default function AfterGameForm({ session, isSaving, onSave, onDirtyChange }: Props) {
  const { t } = useI18n();
  const recapId = useId();
  const recapHintId = useId();
  // Local edit state, reset during render whenever the server values change
  // (avoids setState-in-effect).
  const server = { fullVideoUrl: session.fullVideoUrl ?? "", description: session.description ?? "" };
  const [values, setValues] = useState(server);
  const [lastServer, setLastServer] = useState(server);
  if (lastServer.fullVideoUrl !== server.fullVideoUrl || lastServer.description !== server.description) {
    setLastServer(server);
    setValues(server);
  }
  const changed =
    values.fullVideoUrl.trim() !== server.fullVideoUrl || values.description.trim() !== server.description;

  useEffect(() => {
    onDirtyChange(changed);
    return () => onDirtyChange(false);
  }, [changed, onDirtyChange]);

  return (
    <section className="card bg-base-100 shadow">
      <div className="card-body py-4 gap-3">
        <h2 className="font-semibold text-lg">{t(adminSession, "afterGameHeading")}</h2>
        <label className="form-control gap-1">
          <span className="label-text text-sm font-medium text-base-content">
            {t(adminSession, "videoLabel")}
          </span>
          <input
            className="input input-bordered w-full placeholder:text-base-content/70"
            type="url"
            placeholder={t(adminSession, "videoPlaceholder")}
            value={values.fullVideoUrl}
            onChange={(e) => setValues({ ...values, fullVideoUrl: e.target.value })}
          />
        </label>
        {session.fullVideoUrl && (
          <a href={session.fullVideoUrl} target="_blank" rel="noopener noreferrer"
            className="link link-primary text-sm break-all">
            {session.fullVideoUrl}
          </a>
        )}
        <div className="form-control gap-1">
          <label htmlFor={recapId} className="block label-text text-sm font-medium text-base-content">
            {t(adminSession, "recapLabel")}
          </label>
          <span id={recapHintId} className="text-xs text-base-content/70">
            {t(adminSession, "recapHint")}
          </span>
          <textarea
            id={recapId}
            aria-describedby={recapHintId}
            className="textarea textarea-bordered w-full min-h-28 text-sm placeholder:text-base-content/70"
            placeholder={t(adminSession, "recapPlaceholder")}
            value={values.description}
            onChange={(e) => setValues({ ...values, description: e.target.value })}
          />
        </div>
        <button
          className="btn btn-primary btn-sm self-end"
          disabled={isSaving || !changed}
          onClick={() =>
            onSave({ fullVideoUrl: values.fullVideoUrl.trim(), description: values.description.trim() })
          }
        >
          {isSaving ? t(adminSession, "saving") : t(adminSession, "save")}
        </button>
      </div>
    </section>
  );
}
