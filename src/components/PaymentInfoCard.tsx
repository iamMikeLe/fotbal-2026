import { useState } from "react";
import { mediaUrl } from "../lib/api";
import type { Session } from "../types";

// Payment QR + copyable payment details. Renders nothing when the session has
// neither, so callers can drop it in unconditionally.
export default function PaymentInfoCard({
  session: s,
  title = "Payment info",
  hint,
}: {
  session: Pick<Session, "paymentInfo" | "paymentQr">;
  title?: string;
  hint?: string;
}) {
  const [copied, setCopied] = useState(false);

  const qrSrc = mediaUrl(s.paymentQr?.url);
  if (!qrSrc && !s.paymentInfo) return null;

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

  return (
    <section className="card bg-base-100 shadow">
      <div className="card-body gap-3 p-4 sm:p-6">
        <h2 className="card-title text-base sm:text-lg">{title}</h2>

        {qrSrc && (
          <div className="flex justify-center">
            <img
              src={qrSrc}
              alt="Payment QR"
              className="w-40 h-40 sm:w-48 sm:h-48 object-contain rounded border border-base-300 bg-base-100"
            />
          </div>
        )}

        {s.paymentInfo && (
          <div className="relative">
            <pre className="text-sm whitespace-pre-wrap wrap-break-word rounded-md bg-base-200 p-3 pr-20 font-mono leading-relaxed">
{s.paymentInfo}
            </pre>
            <button
              type="button"
              onClick={copyPaymentInfo}
              className="btn btn-xs btn-primary absolute top-2 right-2"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        )}

        {hint && <p className="text-xs opacity-60">{hint}</p>}
      </div>
    </section>
  );
}
