"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Mail,
  Shield,
  ShieldAlert,
} from "lucide-react";

function ResetPasswordForm() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const email = params.get("email") ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation password do not match.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, newPassword, confirmPassword }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Failed to update password.");
      } else {
        setSuccess(
          data.message || "Password updated successfully. You can now sign in."
        );
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setError("Network error while updating password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="panel-card rounded-2xl w-full max-w-md p-6 border-cyan-500/35 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center">
            <Shield className="w-5 h-5 text-cyan-300" />
          </div>
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
              NULLMESH DEFENSE v2
            </div>
            <h1 className="text-lg font-bold text-white">
              Update Commander Password
            </h1>
          </div>
        </div>

        {email && (
          <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 text-xs font-mono text-slate-300">
            Account: <strong className="text-cyan-300">{email}</strong>
          </div>
        )}

        {!token ? (
          <div className="p-3.5 rounded-lg bg-rose-950/30 border border-rose-500/40 text-xs font-mono text-rose-200 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>
              Missing or invalid password reset token. Please request a fresh
              password update link from the Sign In page.
            </span>
          </div>
        ) : success ? (
          <div className="space-y-4">
            <div className="p-3.5 rounded-lg bg-emerald-950/30 border border-emerald-500/40 text-xs font-mono text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              <span>{success}</span>
            </div>
            <Link
              href="/"
              className="w-full py-2.5 rounded-lg text-xs font-mono font-semibold bg-cyan-500/25 text-cyan-100 border border-cyan-400/50 hover:bg-cyan-500/35 transition flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to Commander Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-[11px] font-mono text-slate-400 block mb-1">
                New Password (min 8 characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new strong password"
                className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:border-cyan-400 outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-mono text-slate-400 block mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:border-cyan-400 outline-none"
              />
            </div>

            {error && (
              <div className="p-2.5 rounded-lg bg-rose-950/35 border border-rose-500/40 text-xs font-mono text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-lg text-xs font-mono font-semibold bg-cyan-500/25 text-cyan-100 border border-cyan-400/50 hover:bg-cyan-500/35 disabled:opacity-40 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              {busy ? "Updating Password..." : "Update Password"}
            </button>
          </form>
        )}

        <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
          <Link href="/" className="hover:text-cyan-300 flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Portal
          </Link>
          <a
            href="mailto:contact@apolloaiglobalcompany.com"
            className="hover:text-cyan-300 flex items-center gap-1"
          >
            <Mail className="w-3.5 h-3.5" /> contact@apolloaiglobalcompany.com
          </a>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center font-mono text-xs text-slate-400">
          Loading secure password reset...
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
