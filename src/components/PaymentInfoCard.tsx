import { useState } from "react";
import { mediaUrl } from "../lib/api";
import { formatPrice } from "../lib/sessions";
import { useI18n } from "../lib/useI18n";
import { sessionMessages } from "../i18n/session";
import type { Session } from "../types";

// Payment QR + copyable payment details. Renders nothing when the session has
// neither, so callers can drop it in unconditionally. `collapsed` shows one line
// that expands on tap; without it the card is always open.
export default function PaymentInfoCard({
  session: s,
  title,
  hint,
  collapsed = false,
}: {
  session: Pick<Session, "paymentInfo" | "paymentQr" | "price">;
  title?: string;
  hint?: string;
  collapsed?: boolean;
}) {
  const { t, language } = useI18n();
  const [copied, setCopied] = useState(false);
  const heading = title ?? t(sessionMessages, "paymentTitle");

  const qrSrc = mediaUrl(s.paymentQr?.url);
  if (!qrSrc && !s.paymentInfo && s.price == null) return null;
  const amount = s.price == null ? null : formatPrice(s.price, language);
  const priceLine = amount && (
    <p className="text-sm">
      {t(sessionMessages, "priceLabel")}: <span className="font-display text-base font-semibold">{amount}</span>
    </p>
  );

  const copyPaymentInfo = async () => {
    if (!s.paymentInfo) return;
    try {
      await navigator.clipboard.writeText(s.paymentInfo);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const body = (
    <>
    {!collapsed && priceLine}
    {qrSrc && (
      <div className="flex justify-center">
        <img
          src={qrSrc}
          alt={t(sessionMessages, "paymentQrAlt")}
          className="w-40 h-40 sm:w-48 sm:h-48 object-contain rounded border border-base-300 bg-base-100"
        />
      </div>
    )}

    {s.paymentInfo && (
      <div className="relative">
        <pre className="text-sm whitespace-pre-wrap wrap-break-word rounded-md bg-base-200 p-3 pr-24 font-mono leading-relaxed">
{s.paymentInfo}
        </pre>
        <button
          type="button"
          onClick={copyPaymentInfo}
          className="btn btn-sm min-h-11 btn-primary absolute top-2 right-2"
        >
          {copied ? t(sessionMessages, "copied") : t(sessionMessages, "copy")}
        </button>
      </div>
    )}

    {hint && <p className="text-sm opacity-70">{hint}</p>}
    </>
  );

  if (collapsed) {
    return (
      <details className="collapse collapse-arrow bg-base-100 shadow">
        <summary className="collapse-title min-h-11 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary">{heading}{amount && <span className="block font-display">{amount}</span>}</summary>
        <div className="collapse-content flex flex-col gap-3">{body}</div>
      </details>
    );
  }

  return (
    <section className="card bg-base-100 shadow">
      <div className="card-body gap-3 p-4 sm:p-6">
        <h2 className="card-title text-base sm:text-lg">{heading}</h2>
        {body}
      </div>
    </section>
  );
}
