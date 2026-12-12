import { Link } from "react-router-dom";
import CopyLinkButton from "../CopyLinkButton";
import ShareButton from "../ShareButton";
import { dashboardMessages } from "../../i18n/dashboard";
import { formatSessionWhen, paidCounts } from "../../lib/sessions";
import { useI18n } from "../../lib/useI18n";
import type { Session } from "../../types";

type Props = {
  session: Session;
  link: string;
  onDelete: (session: Session) => void;
};

export default function SessionRow({ session, link, onDelete }: Props) {
  const { t, language } = useI18n();
  const { paid, total } = paidCounts(session);
  const isFull = total >= session.capacity;
  const status = isFull
    ? { label: t(dashboardMessages, "statusFull"), className: "badge-warning" }
    : session.isOpen
      ? { label: t(dashboardMessages, "statusOpen"), className: "badge-success" }
      : { label: t(dashboardMessages, "statusClosed"), className: "badge-neutral" };

  return (
    <li className="card bg-base-100 shadow-sm">
      <div className="card-body gap-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <Link to={`/admin/s/${session.documentId}`} className="link link-hover font-medium break-words">
            {session.title}
          </Link>
          <span className={`badge shrink-0 ${status.className}`}>{status.label}</span>
        </div>
        <p className="font-display text-lg leading-tight">
          {formatSessionWhen(session.date, session.endDate, t(dashboardMessages, "noDate"), language)}
        </p>
        <p className="text-sm text-base-content/70 break-words">
          {session.location || t(dashboardMessages, "noLocation")}
        </p>
        <p className="flex gap-4 font-display text-lg leading-tight">
          <span>{`${total}/${session.capacity} ${t(dashboardMessages, "players")}`}</span>
          <span>{`${total - paid} ${t(dashboardMessages, "unpaid")}`}</span>
        </p>
        <div className="flex flex-wrap items-start gap-2">
          <CopyLinkButton link={link} />
          <ShareButton session={session} link={link} fallback="none" />
          <button
            type="button"
            onClick={() => onDelete(session)}
            aria-label={`${t(dashboardMessages, "delete")} ${session.title}`}
            className="btn btn-sm btn-outline btn-error"
          >
            {t(dashboardMessages, "delete")}
          </button>
        </div>
      </div>
    </li>
  );
}
