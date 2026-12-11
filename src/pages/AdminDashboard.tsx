import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createSession,
  deleteSession,
  formatSessionWhen,
  listSessions,
  uploadFile,
} from "../lib/sessions";
import { apiErrorMessage, mediaUrl } from "../lib/api";
import CopyLinkButton from "../components/CopyLinkButton";
import type { StrapiMedia } from "../types";

const NEW_PAYMENT_OPTION = "__new__";

type PaymentOption = {
  key: string;
  label: string;
  paymentInfo: string;
  paymentQr: StrapiMedia | null;
};

export default function AdminDashboard() {
  const qc = useQueryClient();
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["sessions"],
    queryFn: listSessions,
  });

  // Every distinct payment info used across past sessions, most recent first,
  // so the admin can pick one instead of retyping it. Deduped by the info
  // text itself (not the QR media id) — re-uploading the same QR image for
  // the same note would otherwise get a new media id and show as a "duplicate".
  const paymentOptions = useMemo<PaymentOption[]>(() => {
    const seen = new Map<string, PaymentOption>();
    for (const s of sessions) {
      if (!s.paymentInfo && !s.paymentQr) continue;
      const normalizedInfo = (s.paymentInfo ?? "").replace(/\r\n/g, "\n").trim();
      const key = normalizedInfo || `qr:${s.paymentQr?.id ?? "none"}`;
      if (seen.has(key)) continue;
      const firstLine = normalizedInfo.split("\n")[0];
      const label =
        (firstLine.length > 40 ? `${firstLine.slice(0, 40)}…` : firstLine) ||
        (s.paymentQr ? "QR code only" : "Saved payment");
      seen.set(key, { key, label, paymentInfo: s.paymentInfo ?? "", paymentQr: s.paymentQr ?? null });
    }
    return Array.from(seen.values());
  }, [sessions]);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [location, setLocation] = useState("");
  const [capacity, setCapacity] = useState(15);
  const [paymentOptionKey, setPaymentOptionKey] = useState(NEW_PAYMENT_OPTION);
  const [paymentInfoValue, setPaymentInfoValue] = useState("");
  const [selectedQr, setSelectedQr] = useState<StrapiMedia | null>(null);
  const [qr, setQr] = useState<File | null>(null);
  const [qrCleared, setQrCleared] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const reusedQr = qrCleared ? null : selectedQr;

  const onSelectPaymentOption = (key: string) => {
    setPaymentOptionKey(key);
    setQr(null);
    setQrCleared(false);
    if (key === NEW_PAYMENT_OPTION) {
      setPaymentInfoValue("");
      setSelectedQr(null);
      return;
    }
    const option = paymentOptions.find((o) => o.key === key);
    setPaymentInfoValue(option?.paymentInfo ?? "");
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
        capacity,
        paymentInfo: paymentInfoValue || undefined,
        paymentQrId,
      });
    },
    onSuccess: () => {
      setTitle(""); setDate(""); setEndDate(""); setLocation(""); setCapacity(15);
      setPaymentOptionKey(NEW_PAYMENT_OPTION); setPaymentInfoValue(""); setSelectedQr(null);
      setQr(null); setQrCleared(false); setError(null);
      qc.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: (e: unknown) => setError(apiErrorMessage(e) || "Could not create the session"),
  });

  const del = useMutation({
    mutationFn: (documentId: string) => deleteSession(documentId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sessions"] }),
    onMutate: () => setDeleteError(null),
    onError: (e: unknown) => setDeleteError(apiErrorMessage(e) || "Could not delete the session"),
  });

  const origin = window.location.origin;

  return (
    <div className="space-y-8">
      <Link to="/admin/debts" className="btn btn-outline btn-block justify-between">
        <span>💸 Who hasn’t paid</span>
        <span className="opacity-40">›</span>
      </Link>

      <section className="card bg-base-100 shadow">
        <div className="card-body">
          <h2 className="card-title">Create new session</h2>
          <form
            onSubmit={(e) => { e.preventDefault(); create.mutate(); }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            <input className="input input-bordered sm:col-span-2"
              placeholder="Title" value={title}
              onChange={(e) => setTitle(e.target.value)} required />
            <label className="form-control">
              <span className="label-text text-xs opacity-60">Start</span>
              <input className="input input-bordered w-full" type="datetime-local"
                value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="form-control">
              <span className="label-text text-xs opacity-60">End</span>
              <input className="input input-bordered w-full" type="datetime-local"
                value={endDate} onChange={(e) => setEndDate(e.target.value)}
                min={date || undefined} />
            </label>
            <input className="input input-bordered" placeholder="Location"
              value={location} onChange={(e) => setLocation(e.target.value)} />
            <input className="input input-bordered" type="number" min={1} max={50}
              value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} />
            {paymentOptions.length > 0 && (
              <label className="form-control sm:col-span-2">
                <span className="label-text text-xs opacity-60">Payment info</span>
                <select className="select select-bordered w-full"
                  value={paymentOptionKey}
                  onChange={(e) => onSelectPaymentOption(e.target.value)}>
                  <option value={NEW_PAYMENT_OPTION}>New (type manually)</option>
                  {paymentOptions.map((o) => (
                    <option key={o.key} value={o.key}>{o.label}</option>
                  ))}
                </select>
              </label>
            )}
            <div className="flex flex-col gap-1.5">
              <input className="file-input file-input-bordered w-full" type="file" accept="image/*"
                onChange={(e) => setQr(e.target.files?.[0] || null)} />
              {!qr && reusedQr && (
                <div className="flex items-center gap-2 text-xs opacity-70">
                  <img src={mediaUrl(reusedQr.url) ?? ""} alt="Saved QR"
                    className="w-8 h-8 object-contain rounded border border-base-300 bg-base-100" />
                  <span>Using selected QR</span>
                  <button type="button" className="btn btn-ghost btn-xs ml-auto"
                    onClick={() => setQrCleared(true)}>Clear</button>
                </div>
              )}
            </div>
            <textarea className="textarea textarea-bordered sm:col-span-2"
              placeholder="Payment info (IBAN, notes...)" rows={2}
              value={paymentInfoValue}
              onChange={(e) => setPaymentInfoValue(e.target.value)} />
            {error && <div className="alert alert-error py-2 text-sm sm:col-span-2">{error}</div>}
            <button type="submit" disabled={create.isPending} className="btn btn-primary sm:col-span-2">
              {create.isPending && <span className="loading loading-spinner loading-sm" />}
              {create.isPending ? "Creating…" : "Create session"}
            </button>
          </form>
        </div>
      </section>

      <section>
        <h2 className="font-semibold mb-3 text-lg">Sessions</h2>
        {deleteError && <div role="alert" className="alert alert-error py-2 text-sm mb-3">{deleteError}</div>}
        {isLoading ? (
          <span className="loading loading-spinner" />
        ) : sessions.length === 0 ? (
          <p className="opacity-60">No sessions yet.</p>
        ) : (
          <ul className="space-y-2">
            {sessions.map((s) => {
              const link = `${origin}/s/${s.documentId}`;
              return (
                <li key={s.documentId} className="card bg-base-100 shadow-sm">
                  <div className="card-body p-4 flex-row items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/admin/s/${s.documentId}`} className="link link-hover font-medium">
                        {s.title}
                      </Link>
                      <div className="text-xs opacity-60 truncate">
                        {formatSessionWhen(s.date, s.endDate)} · {s.location || "—"}
                      </div>
                      <div className="text-xs opacity-40 truncate">{link}</div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <CopyLinkButton link={link} />
                      <button
                        onClick={() => confirm("Delete session?") && del.mutate(s.documentId)}
                        className="btn btn-xs btn-outline btn-error"
                      >Delete</button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
