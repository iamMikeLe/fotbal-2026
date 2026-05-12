import { useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { getSession, registerPlayer, setPlayerPaid } from "../lib/sessions";
import { mediaUrl } from "../lib/api";

const ME_KEY = (sid: string) => `fotbal_me_${sid}`;

export default function PublicSession() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const { data: s, isLoading, error } = useQuery({
    queryKey: ["session", id],
    queryFn: () => getSession(id),
    enabled: !!id,
  });

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [myId, setMyId] = useState<string | null>(() => localStorage.getItem(ME_KEY(id)));

  const players = s?.players ?? [];
  const full = s ? players.length >= s.capacity : false;
  const isDuplicate = (n: string) =>
    players.some((p) => p.name.trim().toLowerCase() === n.trim().toLowerCase());

  const register = useMutation({
    mutationFn: () => registerPlayer(id, { name, phone: phone || undefined }),
    onSuccess: (p) => {
      localStorage.setItem(ME_KEY(id), p.documentId);
      setMyId(p.documentId);
      setName(""); setPhone(""); setFormError(null);
      qc.invalidateQueries({ queryKey: ["session", id] });
    },
    onError: (err) => {
      const msg =
        axios.isAxiosError(err) &&
        (err.response?.data as { error?: { message?: string } } | undefined)?.error?.message;
      setFormError(msg || "Registration failed");
    },
  });

  const togglePaid = useMutation({
    mutationFn: ({ pid, paid }: { pid: string; paid: boolean }) => setPlayerPaid(pid, paid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["session", id] }),
  });

  if (isLoading) return <span className="loading loading-spinner" />;
  if (error || !s) return <p>Session not found.</p>;

  const closed = !s.isOpen;
  const qrSrc = mediaUrl(s.paymentQr?.url);
  const me = myId ? players.find((p) => p.documentId === myId) : null;

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmed = name.trim();
    if (!trimmed) return setFormError("Name is required");
    if (isDuplicate(trimmed)) return setFormError("This name is already registered");
    if (full) return setFormError("Session is full");
    register.mutate();
  };

  return (
    <div className="space-y-6">
      <section className="card bg-base-100 shadow">
        <div className="card-body">
          <h1 className="card-title">{s.title}</h1>
          <p className="text-sm opacity-60">
            {s.date ? new Date(s.date).toLocaleString() : "Date TBA"} · {s.location || "Location TBA"}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <span className="font-medium">{players.length}</span>
            <span className="opacity-60">/ {s.capacity} registered</span>
            {closed && <span className="badge badge-error">closed</span>}
            {!closed && full && <span className="badge badge-error">full</span>}
          </div>
        </div>
      </section>

      {!me && !closed && !full && (
        <section className="card bg-base-100 shadow">
          <div className="card-body">
            <h2 className="card-title">Register</h2>
            <form onSubmit={onSubmit} className="space-y-3">
              <input className="input input-bordered w-full"
                placeholder="Your name" value={name}
                onChange={(e) => setName(e.target.value)} required />
              <input className="input input-bordered w-full"
                placeholder="Phone (optional)" value={phone}
                onChange={(e) => setPhone(e.target.value)} />
              {formError && <div className="alert alert-error py-2 text-sm">{formError}</div>}
              <button type="submit" disabled={register.isPending} className="btn btn-primary w-full">
                {register.isPending && <span className="loading loading-spinner loading-sm" />}
                {register.isPending ? "Registering…" : "Register"}
              </button>
            </form>
          </div>
        </section>
      )}

      {me && (qrSrc || s.paymentInfo) && (
        <section className="card bg-base-100 shadow">
          <div className="card-body">
            <h2 className="card-title">Payment</h2>
            {qrSrc && (
              <img src={qrSrc} alt="Payment QR"
                className="w-48 h-48 object-contain rounded border border-base-300" />
            )}
            {s.paymentInfo && (
              <p className="text-sm whitespace-pre-wrap">{s.paymentInfo}</p>
            )}
            <label className="label cursor-pointer justify-start gap-2 mt-2">
              <input type="checkbox" className="checkbox checkbox-primary" checked={me.paid}
                onChange={(e) => togglePaid.mutate({ pid: me.documentId, paid: e.target.checked })} />
              <span className="label-text">I have paid</span>
            </label>
          </div>
        </section>
      )}

      <section>
        <h2 className="font-semibold mb-3 text-lg">Players</h2>
        {players.length === 0 ? (
          <p className="opacity-60">Be the first to register.</p>
        ) : (
          <ol className="space-y-2">
            {players.map((p, i) => (
              <li key={p.documentId}
                className={`card bg-base-100 shadow-sm ${me?.documentId === p.documentId ? "ring-2 ring-primary" : ""}`}>
                <div className="card-body p-3 flex-row items-center justify-between">
                  <div className="min-w-0">
                    <div className="font-medium truncate">
                      {i + 1}. {p.name}
                    </div>
                    <div className="text-xs opacity-60">
                      {new Date(p.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <span className={`badge badge-sm ${p.paid ? "badge-success" : "badge-ghost"}`}>
                    {p.paid ? "Paid" : "Unpaid"}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
