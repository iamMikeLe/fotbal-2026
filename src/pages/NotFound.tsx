import ErrorState from "../components/ErrorState";
import { common } from "../i18n/common";
import { useI18n } from "../lib/useI18n";

export default function NotFound() {
  const { t } = useI18n();
  return <ErrorState heading message={t(common, "pageNotFound")} />;
}
