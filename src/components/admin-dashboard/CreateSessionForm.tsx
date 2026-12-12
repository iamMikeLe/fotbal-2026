import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { dashboardMessages } from "../../i18n/dashboard";
import { apiErrorMessage, mediaUrl } from "../../lib/api";
import { createSession, parsePrice, uploadFile } from "../../lib/sessions";
import { useI18n } from "../../lib/useI18n";
import type { Session, StrapiMedia } from "../../types";

const NEW_PAYMENT_OPTION = "__new__";
const MAX_CAPACITY = 50;

type PaymentOption = {
  key: string;
  label: string;
  paymentInfo: string;
  paymentQr: StrapiMedia | null;
};

type Props = {
  sessions: Session[];
  onDone: () => void;
};

const fieldLabel = "label-text text-sm font-medium text-base-content";

export default function CreateSessionForm({ sessions, onDone }: Props) {
  const { t } = useI18n();
  const queryClient = useQueryClient();

  // Every distinct payment info used across past sessions, most recent first, so the
  // admin can pick one instead of retyping it. Deduped by the info text itself (not the
  // QR media id): re-uploading the same QR image would otherwise look like a new one.
  const seen = new Map<string, PaymentOption>();
  for (const s of sessions) {
    if (!s.paymentInfo && !s.paymentQr) continue;
    const normalizedInfo = (s.paymentInfo ?? "").replace(/\r\n/g, "\n").trim();
    const key = normalizedInfo || `qr:${s.paymentQr?.id ?? "none"}`;
    if (seen.has(key)) continue;
    const firstLine = normalizedInfo.split("\n")[0];
    const label =
      (firstLine.length > 40 ? `${firstLine.slice(0, 40)}…` : firstLine) ||
      (s.paymentQr ? t(dashboardMessages, "paymentQrOnly") : t(dashboardMessages, "paymentSaved"));
    seen.set(key, { key, label, paymentInfo: s.paymentInfo ?? "", paymentQr: s.paymentQr ?? null });
  }
  const paymentOptions = Array.from(seen.values());

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [location, setLocation] = useState("");
  const [capacity, setCapacity] = useState("15");
  const [price, setPrice] = useState("");
  const [paymentOptionKey, setPaymentOptionKey] = useState(NEW_PAYMENT_OPTION);
  const [paymentInfo, setPaymentInfo] = useState("");
  const [selectedQr, setSelectedQr] = useState<StrapiMedia | null>(null);
  const [qr, setQr] = useState<File | null>(null);
  const [qrCleared, setQrCleared] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reusedQr = qrCleared ? null : selectedQr;
  const capacityNumber = Number(capacity);
  const capacityValid =
    capacity.trim() !== "" && Number.isInteger(capacityNumber) && capacityNumber >= 1 && capacityNumber <= MAX_CAPACITY;

  const onSelectPaymentOption = (key: string) => {
    setPaymentOptionKey(key);
    setQr(null);
    setQrCleared(false);
    const option = paymentOptions.find((o) => o.key === key);
    setPaymentInfo(option?.paymentInfo ?? "");
    setSelectedQr(option?.paymentQr ?? null);
  };

  const create = useMutation({
    mutationFn: async () => {
      let paymentQrId: number | undefined;
      if (qr) paymentQrId = await uploadFile(qr);
      else if (reusedQr) paymentQrId = reusedQr.id;
      return createSession({
        title,
        date: date || undefined,
        endDate: endDate || undefined,
        location: location || undefined,
        capacity: capacityNumber,
        paymentInfo: paymentInfo || undefined,
        price: parsePrice(price).value ?? undefined,
        paymentQrId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      onDone();
    },
    onError: (e: unknown) => setError(apiErrorMessage(e) || t(dashboardMessages, "createFailed")),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!capacityValid) return setError(t(dashboardMessages, "capacityInvalid"));
    if (!parsePrice(price).valid) return setError(t(dashboardMessages, "priceInvalid"));
    setError(null);
    create.mutate();
  };

  return (
    <section className="card bg-base-100 shadow">
      <form onSubmit={submit} noValidate className="card-body grid grid-cols-1 gap-3 sm:grid-cols-2">
        <h2 className="card-title sm:col-span-2">{t(dashboardMessages, "createTitle")}</h2>
        <label className="form-control sm:col-span-2">
          <span className={fieldLabel}>{t(dashboardMessages, "title")}</span>
          <input className="input input-bordered w-full" value={title} required autoFocus
            onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="form-control">
          <span className={fieldLabel}>{t(dashboardMessages, "start")}</span>
          <input className="input input-bordered w-full" type="datetime-local"
            value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="form-control">
          <span className={fieldLabel}>{t(dashboardMessages, "end")}</span>
          <input className="input input-bordered w-full" type="datetime-local"
            value={endDate} min={date || undefined} onChange={(e) => setEndDate(e.target.value)} />
        </label>
        <label className="form-control">
          <span className={fieldLabel}>{t(dashboardMessages, "location")}</span>
          <input className="input input-bordered w-full" value={location}
            onChange={(e) => setLocation(e.target.value)} />
        </label>
        <label className="form-control">
          <span className={fieldLabel}>{t(dashboardMessages, "capacity")}</span>
          <input className="input input-bordered w-full" type="number" inputMode="numeric" required
            min={1} max={MAX_CAPACITY} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
        </label>
        <label className="form-control sm:col-span-2">
          <span className={fieldLabel}>{t(dashboardMessages, "price")}</span>
          <input className="input input-bordered w-full font-display" type="number" inputMode="numeric"
            min={0} step={1} value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        {paymentOptions.length > 0 && (
          <label className="form-control sm:col-span-2">
            <span className={fieldLabel}>{t(dashboardMessages, "paymentInfo")}</span>
            <select className="select select-bordered w-full" value={paymentOptionKey}
              onChange={(e) => onSelectPaymentOption(e.target.value)}>
              <option value={NEW_PAYMENT_OPTION}>{t(dashboardMessages, "paymentNew")}</option>
              {paymentOptions.map((o) => (
                <option key={o.key} value={o.key}>{o.label}</option>
              ))}
            </select>
          </label>
        )}
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label className="form-control">
            <span className={fieldLabel}>{t(dashboardMessages, "paymentQr")}</span>
            <input className="file-input file-input-bordered w-full" type="file" accept="image/*"
              onChange={(e) => setQr(e.target.files?.[0] || null)} />
          </label>
          {!qr && reusedQr && (
            <div className="flex items-center gap-2 text-sm">
              <img src={mediaUrl(reusedQr.url) ?? ""} alt={t(dashboardMessages, "savedQr")}
                className="h-8 w-8 rounded border border-base-300 bg-base-100 object-contain" />
              <span>{t(dashboardMessages, "usingSelectedQr")}</span>
              <button type="button" className="btn btn-ghost btn-sm ml-auto" onClick={() => setQrCleared(true)}>
                {t(dashboardMessages, "clear")}
              </button>
            </div>
          )}
        </div>
        <label className="form-control sm:col-span-2">
          <span className={fieldLabel}>{t(dashboardMessages, "paymentNotes")}</span>
          <textarea className="textarea textarea-bordered w-full" rows={2} value={paymentInfo}
            onChange={(e) => setPaymentInfo(e.target.value)} />
        </label>
        {error && <div role="alert" className="alert alert-error py-2 text-sm sm:col-span-2">{error}</div>}
        <div className="flex gap-2 sm:col-span-2">
          <button type="button" className="btn" onClick={onDone}>{t(dashboardMessages, "cancel")}</button>
          <button type="submit" disabled={create.isPending} className="btn btn-primary flex-1">
            {create.isPending && <span className="loading loading-spinner loading-sm" />}
            {create.isPending ? t(dashboardMessages, "creating") : t(dashboardMessages, "createSession")}
          </button>
        </div>
      </form>
    </section>
  );
}
