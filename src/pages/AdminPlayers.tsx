import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { listSessions } from "../lib/sessions";
import {
  collectPlayerStats,
  sortPlayerStats,
  type SortDirection,
  type StatsColumn,
} from "../lib/playerStats";
import { useDocumentTitle } from "../lib/useDocumentTitle";
import { titles } from "../i18n/titles";
import { useI18n } from "../lib/useI18n";
import { players } from "../i18n/players";

const columns: StatsColumn[] = ["name", "games", "cancellations", "unpaid", "lastGame"];

export default function AdminPlayers() {
  const { t, language } = useI18n();
  useDocumentTitle(t(titles, "players"));
  const { data: sessions = [], isLoading, isError } = useQuery({
    queryKey: ["sessions"],
    queryFn: listSessions,
  });
  const [column, setColumn] = useState<StatsColumn>("games");
  const [direction, setDirection] = useState<SortDirection>("desc");

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  const rows = sortPlayerStats(collectPlayerStats(sessions), column, direction, language);

  // A second click on the sorted column flips it; a new column starts with the
  // most useful order (names A-Z, everything else biggest or latest first).
  const sortBy = (next: StatsColumn) => {
    if (next === column) {
      setDirection(direction === "asc" ? "desc" : "asc");
    } else {
      setColumn(next);
      setDirection(next === "name" ? "asc" : "desc");
    }
  };

  const formatDate = (iso: string | null) =>
    iso
      ? new Intl.DateTimeFormat(language === "cs" ? "cs-CZ" : "en-GB", {
          day: "numeric",
          month: "numeric",
          year: "2-digit",
        }).format(new Date(iso))
      : t(players, "noDate");

  return (
    <section className="card bg-base-100 shadow">
      <div className="card-body p-3 sm:p-6 gap-4">
        <h1 className="card-title text-xl leading-tight">{t(players, "title")}</h1>
        {isError ? (
          <div role="alert" className="alert alert-error py-2 text-sm">{t(players, "loadFailed")}</div>
        ) : rows.length === 0 ? (
          <p className="opacity-80">{t(players, "noGames")}</p>
        ) : (
          <table className="table table-sm">
            <thead>
              <tr>
                {columns.map((id) => (
                  <th
                    key={id}
                    scope="col"
                    aria-sort={
                      id === column ? (direction === "asc" ? "ascending" : "descending") : undefined
                    }
                    className="p-0 text-left align-bottom"
                  >
                    <button
                      type="button"
                      onClick={() => sortBy(id)}
                      className="btn btn-ghost btn-sm min-h-11 h-auto w-full justify-start px-1 text-xs font-semibold leading-tight whitespace-normal break-words text-left"
                    >
                      {t(players, id)}
                      {id === column && <span aria-hidden="true">{direction === "asc" ? "▲" : "▼"}</span>}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key}>
                  <td className="px-1 font-semibold break-words">{row.name}</td>
                  <td className="px-1">{row.games}</td>
                  <td className="px-1">{row.cancellations}</td>
                  <td className={`px-1 ${row.unpaid > 0 ? "font-semibold text-error" : ""}`}>
                    {row.unpaid}
                  </td>
                  <td className="px-1 whitespace-nowrap">{formatDate(row.lastGame)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
