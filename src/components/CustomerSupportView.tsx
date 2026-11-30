"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Headphones,
  Mail,
  Send,
  ShieldCheck,
} from "lucide-react";

const SUPPORT_EMAIL = "contact@apolloaiglobalcompany.com";

export default function CustomerSupportView({
  defaultEmail,
}: {
  defaultEmail?: string;
}) {
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [subject, setSubject] = useState("License Activation / Enterprise Inquiry");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setConfirmation(null);
    setBusy(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, subject, message }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Could not submit support request.");
      } else {
        setConfirmation(
          data.message || `Support request routed to ${SUPPORT_EMAIL}.`
        );
        setMessage("");
      }
    } catch {
      setError("Network error submitting support request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="panel-card rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-400">
            <Headphones className="w-4 h-4" />
            Apollo AI Global — 24/7 Customer Support &amp; License Activation Desk
          </div>
          <h2 className="text-xl font-semibold text-white mt-1">
            Customer Support &amp; Sovereign Deployment Assistance
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Need help activating your Stripe subscription license key, configuring
            air-gapped SCIF deployments, or resolving account access? Contact our
            engineering desk directly.
          </p>
        </div>

        <a
          href={`mailto:${SUPPORT_EMAIL}?subject=NullMesh%20Defense%20Support`}
          className="px-4 py-2.5 rounded-lg text-xs font-mono font-semibold bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 hover:bg-cyan-500/30 transition flex items-center gap-2 self-start shrink-0"
        >
          <Mail className="w-4 h-4" />
          {SUPPORT_EMAIL}
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="panel-card rounded-xl p-5 space-y-4 text-xs font-mono">
          <div className="text-cyan-400 uppercase tracking-wider font-semibold">
            Direct Channels
          </div>
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-slate-950/75 border border-slate-800">
              <div className="text-slate-500 text-[10px]">OFFICIAL SUPPORT EMAIL</div>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-cyan-300 font-semibold hover:underline break-all block mt-0.5"
              >
                {SUPPORT_EMAIL}
              </a>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/75 border border-slate-800">
              <div className="text-slate-500 text-[10px]">STRIPE LICENSE ISSUANCE</div>
              <div className="text-slate-300 mt-0.5 leading-relaxed">
                After completing Stripe Checkout ($12,500/mo Tactical or $45,000/mo
                Enterprise), forward your receipt to{" "}
                <span className="text-cyan-300">{SUPPORT_EMAIL}</span> to receive
                your signed <code className="text-emerald-300">NMD-*</code>{" "}
                activation key.
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/75 border border-slate-800 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-slate-300">
                PQC-verified response SLA: &lt; 2 hours for Enterprise &amp;
                Sovereign customers.
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 panel-card rounded-xl p-5">
          <div className="text-xs font-mono uppercase tracking-wider text-emerald-400 mb-4">
            Submit Encrypted Support Ticket
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-mono text-slate-400 block mb-1">
                  Your Registered Email ID
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="commander@organization.com"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:border-cyan-400 outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-mono text-slate-400 block mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:border-cyan-400 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-mono text-slate-400 block mb-1">
                Message / Stripe Receipt Reference
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your licensing, deployment, or technical request..."
                className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-100 focus:border-cyan-400 outline-none resize-none"
              />
            </div>

            {error && (
              <div className="p-2.5 rounded-lg bg-rose-950/35 border border-rose-500/40 text-xs font-mono text-rose-200">
                {error}
              </div>
            )}

            {confirmation && (
              <div className="p-3 rounded-lg bg-emerald-950/25 border border-emerald-500/40 text-xs font-mono text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{confirmation}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-lg text-xs font-mono font-semibold bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 hover:bg-cyan-500/30 disabled:opacity-40 transition cursor-pointer flex items-center gap-2"
            >
              <Send className="w-3.5 h-3.5" />
              {busy ? "Routing Ticket..." : "Send to Customer Support"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
