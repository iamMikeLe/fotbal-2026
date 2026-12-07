import { useState } from "react";
import { isoToLocal } from "../../lib/sessions";
import { mediaUrl } from "../../lib/api";
import type { Session } from "../../types";

type DetailsForm = {
  title: string;
  date: string;
  endDate: string;
  location: string;
  capacity: number;
  paymentInfo: string;
};

export type DetailsSave = {
  details: DetailsForm;
  qr: File | null;
  qrCleared: boolean;
};

function toDetailsForm(s: Session): DetailsForm {
  return {
    title: s.title,
    date: isoToLocal(s.date),
    endDate: isoToLocal(s.endDate),
    location: s.location ?? "",
    capacity: s.capacity,
    paymentInfo: s.paymentInfo ?? "",
  };
}

type Props = {
  session: Session;
  isSaving: boolean;
  // onSaved runs after a successful save, to reset the pending QR change.
  onSave: (values: DetailsSave, onSaved: () => void) => void;
};

export default function SessionDetailsForm({ session, isSaving, onSave }: Props) {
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
  const qrSrc = mediaUrl(session.paymentQr?.url);

  return (
    <section className="card bg-base-100 shadow">
      <div className="card-body py-4 gap-3">
        <h2 className="font-semibold text-sm opacity-70">Session details</h2>
        <input className="input input-bordered w-full" placeholder="Title"
          value={details.title}
          onChange={(e) => setDetails({ ...details, title: e.target.value })} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="form-control">
            <span className="label-text text-xs opacity-60">Start</span>
            <input className="input input-bordered w-full" type="datetime-local"
              value={details.date}
              onChange={(e) => setDetails({ ...details, date: e.target.value })} />
          </label>
          <label className="form-control">
            <span className="label-text text-xs opacity-60">End</span>
            <input className="input input-bordered w-full" type="datetime-local"
              value={details.endDate}
              min={details.date || undefined}
              onChange={(e) => setDetails({ ...details, endDate: e.target.value })} />
          </label>
          <input className="input input-bordered" placeholder="Location"
            value={details.location}
            onChange={(e) => setDetails({ ...details, location: e.target.value })} />
          <label className="form-control">
            <span className="label-text text-xs opacity-60">Capacity</span>
            <input className="input input-bordered w-full" type="number" min={1} max={50}
              value={details.capacity}
              onChange={(e) => setDetails({ ...details, capacity: Number(e.target.value) })} />
          </label>
        </div>
        <textarea className="textarea textarea-bordered w-full" rows={2}
          placeholder="Payment info (IBAN, notes...)"
          value={details.paymentInfo}
          onChange={(e) => setDetails({ ...details, paymentInfo: e.target.value })} />
        <div className="flex flex-col gap-1.5">
          <span className="label-text text-xs opacity-60">Payment QR</span>
          {qrSrc && !qr && !qrCleared && (
            <div className="flex items-center gap-2 text-xs opacity-70">
              <img src={qrSrc} alt="Payment QR"
                className="w-10 h-10 object-contain rounded border border-base-300 bg-base-100" />
              <button type="button" className="btn btn-ghost btn-xs"
                onClick={() => setQrCleared(true)}>Remove</button>
            </div>
          )}
          <input className="file-input file-input-bordered w-full" type="file" accept="image/*"
            onChange={(e) => { setQr(e.target.files?.[0] || null); setQrCleared(false); }} />
        </div>
        <button
          className="btn btn-primary btn-sm self-end"
          disabled={isSaving || (!detailsChanged && !qr && !qrCleared)}
          onClick={() =>
            onSave({ details, qr, qrCleared }, () => {
              setQr(null);
              setQrCleared(false);
            })
          }
        >
          {isSaving ? "Saving…" : "Save details"}
        </button>
      </div>
    </section>
  );
}
