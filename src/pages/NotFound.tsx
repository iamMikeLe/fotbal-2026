import ErrorState from "../components/ErrorState";
import { common } from "../i18n/common";
import { titles } from "../i18n/titles";
import { useDocumentTitle } from "../lib/useDocumentTitle";
import { useI18n } from "../lib/useI18n";

export default function NotFound() {
  const { t } = useI18n();
  useDocumentTitle(t(titles, "pageNotFound"));
  return <ErrorState heading message={t(common, "pageNotFound")} />;
}
