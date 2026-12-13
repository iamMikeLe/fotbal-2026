import { useEffect, useState } from "react";
import { adminSession } from "../../i18n/adminSession";
import { isoToLocal, parsePrice } from "../../lib/sessions";
import { mediaUrl } from "../../lib/api";
import { useI18n } from "../../lib/useI18n";
import type { Session } from "../../types";

const MAX_CAPACITY = 50;

type DetailsForm = {
  title: string;
  date: string;
  endDate: string;
  location: string;
  capacity: string; // kept as typed so an empty field can be told apart from 0
  paymentInfo: string;
  price: string; // whole crowns as typed; empty means no price
};

export type DetailsSave = {
  details: Omit<DetailsForm, "capacity" | "price"> & { capacity: number; price: number | null };
  qr: File | null;
  qrCleared: boolean;
};

function toDetailsForm(s: Session): DetailsForm {
  return {
    title: s.title,
    date: isoToLocal(s.date),
    endDate: isoToLocal(s.endDate),
    location: s.location ?? "",
    capacity: String(s.capacity),
    paymentInfo: s.paymentInfo ?? "",
    price: s.price == null ? "" : String(s.price),
  };
}

type Props = {
  session: Session;
  isSaving: boolean;
  // onSaved runs after a successful save, to reset the pending QR change.
  onSave: (values: DetailsSave, onSaved: () => void) => void;
  onDirtyChange: (dirty: boolean) => void;
};

const fieldLabel = "label-text text-sm font-medium text-base-content";

export default function SessionDetailsForm({ session, isSaving, onSave, onDirtyChange }: Props) {
  const { t } = useI18n();
  // Local edit state, reset during render whenever the server value changes
  // (avoids setState-in-effect).
  const serverDetails = toDetailsForm(session);
  const [details, setDetails] = useState(serverDetails);
  const [lastServerDetails, setLastServerDetails] = useState(serverDetails);
  if (JSON.stringify(lastServerDetails) !== JSON.stringify(serverDetails)) {
    setLastServerDetails(serverDetails);
    setDetails(serverDetails);
  }
  const [qr, setQr] = useState<File | null>(null);
  const [qrCleared, setQrCleared] = useState(false);
  const detailsChanged = JSON.stringify(details) !== JSON.stringify(serverDetails);
  const dirty = detailsChanged || qr !== null || qrCleared;
  const capacity = details.capacity.trim() === "" ? NaN : Number(details.capacity);
  const capacityValid = Number.isInteger(capacity) && capacity >= 1 && capacity <= MAX_CAPACITY;
  const price = parsePrice(details.price);
  const qrSrc = mediaUrl(session.paymentQr?.url);

  useEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);

  return (
    <section className="card bg-base-100 shadow">
      <div className="card-body py-4 gap-3">
        <h2 className="font-semibold text-lg">{t(adminSession, "detailsHeading")}</h2>
        <label className="form-control gap-1">
          <span className={fieldLabel}>{t(adminSession, "title")}</span>
          <input className="input input-bordered w-full"
            value={details.title}
            onChange={(e) => setDetails({ ...details, title: e.target.value })} />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="form-control gap-1">
            <span className={fieldLabel}>{t(adminSession, "start")}</span>
            <input className="input input-bordered w-full font-display" type="datetime-local"
              value={details.date}
              onChange={(e) => setDetails({ ...details, date: e.target.value })} />
          </label>
          <label className="form-control gap-1">
            <span className={fieldLabel}>{t(adminSession, "end")}</span>
            <input className="input input-bordered w-full font-display" type="datetime-local"
              value={details.endDate}
              min={details.date || undefined}
              onChange={(e) => setDetails({ ...details, endDate: e.target.value })} />
          </label>
          <label className="form-control gap-1">
            <span className={fieldLabel}>{t(adminSession, "location")}</span>
            <input className="input input-bordered w-full"
              value={details.location}
              onChange={(e) => setDetails({ ...details, location: e.target.value })} />
          </label>
          <label className="form-control gap-1">
            <span className={fieldLabel}>{t(adminSession, "capacity")}</span>
            <input className="input input-bordered w-full font-display" type="number"
              min={1} max={MAX_CAPACITY}
              aria-invalid={!capacityValid}
              value={details.capacity}
              onChange={(e) => setDetails({ ...details, capacity: e.target.value })} />
            {!capacityValid && (
              <span className="text-sm text-error">{t(adminSession, "capacityInvalid")}</span>
            )}
          </label>
          <label className="form-control gap-1">
            <span className={fieldLabel}>{t(adminSession, "price")}</span>
            <input className="input input-bordered w-full font-display" type="number" inputMode="numeric"
              min={0} step={1}
              aria-invalid={!price.valid}
              value={details.price}
              onChange={(e) => setDetails({ ...details, price: e.target.value })} />
            {!price.valid && (
              <span className="text-sm text-error">{t(adminSession, "priceInvalid")}</span>
            )}
          </label>
        </div>
        <label className="form-control gap-1">
          <span className={fieldLabel}>{t(adminSession, "paymentInfo")}</span>
          <textarea className="textarea textarea-bordered w-full" rows={2}
            value={details.paymentInfo}
            onChange={(e) => setDetails({ ...details, paymentInfo: e.target.value })} />
        </label>
        <div className="flex flex-col gap-1.5">
          {qrSrc && !qr && !qrCleared && (
            <div className="flex items-center gap-3">
              <img src={qrSrc} alt={t(adminSession, "paymentQrAlt")}
                className="w-40 h-40 object-contain rounded border border-base-300 bg-base-100" />
              <button type="button" className="btn btn-ghost btn-sm"
                onClick={() => setQrCleared(true)}>{t(adminSession, "removeQr")}</button>
            </div>
          )}
          <label className="form-control gap-1">
            <span className={fieldLabel}>{t(adminSession, "paymentQr")}</span>
            <input className="file-input file-input-bordered w-full" type="file" accept="image/*"
              onChange={(e) => { setQr(e.target.files?.[0] || null); setQrCleared(false); }} />
          </label>
        </div>
        <button
          className="btn btn-primary btn-sm self-end"
          disabled={isSaving || !dirty || !capacityValid || !price.valid}
          onClick={() =>
            onSave({ details: { ...details, capacity, price: price.value }, qr, qrCleared }, () => {
              setQr(null);
              setQrCleared(false);
            })
          }
        >
          {isSaving ? t(adminSession, "saving") : t(adminSession, "saveDetails")}
        </button>
      </div>
    </section>
  );
}
