import { sessionMessages } from "../i18n/session";
import { useI18n } from "../lib/useI18n";

// One cell per place; taken places are filled. Colours come from the theme, so it
// reads on the green header and anywhere else.
export default function SpotStrip({ taken, capacity }: { taken: number; capacity: number }) {
  const { t } = useI18n();
  const filled = Math.min(taken, capacity);

  return (
    <div
      role="img"
      aria-label={`${taken} / ${capacity} ${t(sessionMessages, "registered")}`}
      className="flex gap-1"
    >
      {Array.from({ length: capacity }, (_, index) => {
        const isTaken = index < filled;
        return (
          <span
            key={index}
            data-spot={isTaken ? "taken" : "free"}
            className={`h-3 min-w-0 flex-1 rounded-sm border ${
              isTaken ? "border-primary bg-primary" : "border-current opacity-60"
            }`}
          />
        );
      })}
    </div>
  );
}
