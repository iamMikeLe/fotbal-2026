import { Link } from "react-router-dom";
import { common } from "../i18n/common";
import { useI18n } from "../lib/useI18n";

type Props = {
  message: string;
  // Render the message as the page's <h1> (a whole-page state) instead of an inline alert.
  heading?: boolean;
  // Leave out when trying again can't help (the page doesn't exist).
  onRetry?: () => void;
};

export default function ErrorState({ message, heading, onRetry }: Props) {
  const { t } = useI18n();
  return (
    <div role={heading ? undefined : "alert"} className="card bg-base-100 shadow">
      <div className="card-body items-center gap-4 text-center">
        {heading
          ? <h1 className="text-lg font-semibold">{message}</h1>
          : <p className="text-lg font-semibold">{message}</p>}
        <div className="flex flex-wrap justify-center gap-2">
          {onRetry && (
            <button type="button" className="btn btn-primary min-h-11" onClick={onRetry}>
              {t(common, "retry")}
            </button>
          )}
          <Link to="/" className="btn btn-ghost min-h-11">
            {t(common, "backHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}
