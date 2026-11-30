"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Atom,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  GitBranch,
  Headphones,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Network,
  Satellite,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import CommandTopologyView from "./CommandTopologyView";
import CDTVerifierView from "./CDTVerifierView";
import PQCVaultView from "./PQCVaultView";
import BB84QkdView from "./BB84QkdView";
import SudarshanGridView from "./SudarshanGridView";
import PQCCyberSocView from "./PQCCyberSocView";
import PricingPlansView from "./PricingPlansView";
import CustomerSupportView from "./CustomerSupportView";

type TabId =
  | "topology"
  | "cdt"
  | "pqc"
  | "bb84"
  | "sudarshan"
  | "cybersoc"
  | "pricing"
  | "support";

interface AuthUser {
  id: string;
  email: string;
  mobile: string;
  subscriptionStatus: "UNPAID" | "ACTIVE";
  plan: string;
  activatedAt: string | null;
}

const SUPPORT_EMAIL = "contact@apolloaiglobalcompany.com";
const STRIPE_TACTICAL = "https://buy.stripe.com/fZu14fbtIbGd3mL8km2oE1w";
const STRIPE_ENTERPRISE = "https://buy.stripe.com/3cI14fdBQaC9e1p0RU2oE1v";

const PROTECTED_TABS: Array<{
  id: TabId;
  label: string;
  shortLabel: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "topology",
    label: "Multi-Domain Router",
    shortLabel: "Router",
    badge: "ISL·RF·HF",
    icon: Satellite,
  },
  {
    id: "cdt",
    label: "CDT Formal Verifier",
    shortLabel: "CDT",
    badge: "v0 PARITY",
    icon: GitBranch,
  },
  {
    id: "pqc",
    label: "PQC & DTN Vault",
    shortLabel: "PQC Vault",
    badge: "FIPS 203/204",
    icon: Lock,
  },
  {
    id: "bb84",
    label: "BB84 QKD & QBER Lab",
    shortLabel: "BB84 QKD",
    badge: "11% BOUND",
    icon: Atom,
  },
  {
    id: "sudarshan",
    label: "Sudarshan CRDT Grid",
    shortLabel: "Sudarshan",
    badge: "BFT+CRDT",
    icon: Network,
  },
  {
    id: "cybersoc",
    label: "PQC CyberSOC",
    shortLabel: "CyberSOC",
    badge: "ZERO-TRUST",
    icon: ShieldAlert,
  },
];

const PUBLIC_TABS: Array<{
  id: TabId;
  label: string;
  shortLabel: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "pricing",
    label: "Pricing & Plans",
    shortLabel: "Pricing",
    badge: "STRIPE",
    icon: CreditCard,
  },
  {
    id: "support",
    label: "Customer Support",
    shortLabel: "Support",
    badge: "24/7",
    icon: Headphones,
  },
];

export default function NullMeshPlatform() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>("topology");

  // Auth / Forgot Password states
  const [authMode, setAuthMode] = useState<"signin" | "signup" | "forgot">(
    "signin"
  );
  const [emailInput, setEmailInput] = useState("");
  const [mobileInput, setMobileInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [confirmPasswordInput, setConfirmPasswordInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [resetLinkPath, setResetLinkPath] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Paid License Activation states
  const [licenseInput, setLicenseInput] = useState("");
  const [licenseError, setLicenseError] = useState<string | null>(null);
  const [licenseSuccess, setLicenseSuccess] = useState<string | null>(null);
  const [licenseBusy, setLicenseBusy] = useState(false);

  const hasPaidAccess = user?.subscriptionStatus === "ACTIVE";

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data: { authenticated?: boolean; user?: AuthUser | null }) => {
        if (data.authenticated && data.user) {
          setUser(data.user);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingSession(false));
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setResetLinkPath(null);
    setAuthBusy(true);

    try {
      if (authMode === "forgot") {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: emailInput }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          message?: string;
          resetPath?: string;
          error?: string;
        };
        if (!res.ok) {
          setAuthError(data.error || "Could not generate reset link.");
        } else {
          setAuthSuccess(
            data.message || "Password update link generated for your account."
          );
          if (data.resetPath) setResetLinkPath(data.resetPath);
        }
        return;
      }

      if (authMode === "signup") {
        if (passwordInput !== confirmPasswordInput) {
          setAuthError("Password and confirmation password do not match.");
          return;
        }
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: emailInput,
            mobile: mobileInput,
            password: passwordInput,
            confirmPassword: confirmPasswordInput,
          }),
        });
        const data = (await res.json()) as {
          user?: AuthUser;
          error?: string;
        };
        if (!res.ok) {
          setAuthError(data.error || "Registration failed.");
        } else if (data.user) {
          setUser(data.user);
          setPasswordInput("");
          setConfirmPasswordInput("");
        }
        return;
      }

      // Sign In
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: emailInput, password: passwordInput }),
      });
      const data = (await res.json()) as { user?: AuthUser; error?: string };
      if (!res.ok) {
        setAuthError(data.error || "Sign in failed.");
      } else if (data.user) {
        setUser(data.user);
        setPasswordInput("");
      }
    } catch {
      setAuthError("Network error communicating with authentication server.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleActivateLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    setLicenseError(null);
    setLicenseSuccess(null);
    setLicenseBusy(true);
    try {
      const res = await fetch("/api/billing/activate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ licenseKey: licenseInput }),
      });
      const data = (await res.json()) as {
        user?: AuthUser;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setLicenseError(data.error || "License verification failed.");
      } else if (data.user) {
        setUser(data.user);
        setLicenseSuccess(data.message || "Paid subscription activated.");
        setLicenseInput("");
        setActiveTab("topology");
      }
    } catch {
      setLicenseError("Network error during license verification.");
    } finally {
      setLicenseBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setActiveTab("topology");
  };

  const isPublicTab = activeTab === "pricing" || activeTab === "support";
  const showPaywallGate = !isPublicTab && !hasPaidAccess;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Tactical Command Bar */}
      <header className="sticky top-0 z-30 border-b border-cyan-500/15 bg-[#050810]/95 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center shadow-[0_0_20px_rgba(34,211,238,0.2)]">
              <Shield className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-white tracking-wider text-sm sm:text-base">
                  NULLMESH DEFENSE
                </span>
                <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 font-mono text-[10px] text-cyan-300">
                  v2.0 PQC
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-400 hidden xl:block whitespace-nowrap">
                Autonomous · Distributed · Quantum-Safe · Multi-Domain · Disruption-Tolerant
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="hidden md:flex items-center gap-1.5 text-[11px] font-mono px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-cyan-300 hover:border-cyan-500/30 transition"
            >
              <Mail className="w-3.5 h-3.5 text-cyan-400" />
              {SUPPORT_EMAIL}
            </a>

            {user ? (
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border flex items-center gap-1.5 ${
                    hasPaidAccess
                      ? "bg-emerald-500/15 text-emerald-200 border-emerald-500/35"
                      : "bg-amber-500/15 text-amber-200 border-amber-500/35"
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{user.email}</span>
                  <span className="font-bold">
                    {hasPaidAccess ? "PAID ACTIVE" : "UNPAID"}
                  </span>
                </span>
                <button
                  onClick={handleLogout}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-mono bg-slate-900 text-slate-300 border border-slate-700 hover:text-white transition cursor-pointer flex items-center gap-1"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setAuthMode("signin");
                  setActiveTab("topology");
                }}
                className="px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold bg-cyan-500/15 text-cyan-200 border border-cyan-400/40 hover:bg-cyan-500/25 transition cursor-pointer flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Commander Sign In
              </button>
            )}
          </div>
        </div>

        {/* Navigation Strip */}
        <div className="border-t border-slate-800/80 bg-[#070c18]/90">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex items-center gap-1.5 overflow-x-auto py-2">
            {PROTECTED_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-mono flex items-center gap-2 whitespace-nowrap border transition cursor-pointer ${
                    isActive
                      ? "bg-cyan-500/15 text-cyan-200 border-cyan-400/50"
                      : "bg-transparent text-slate-400 border-transparent hover:bg-slate-900/80 hover:text-slate-200"
                  }`}
                >
                  {hasPaidAccess ? (
                    <Icon className="w-4 h-4 shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  )}
                  <span className="hidden md:inline">{tab.label}</span>
                  <span className="md:hidden">{tab.shortLabel}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] ${
                      !hasPaidAccess
                        ? "bg-amber-500/15 text-amber-300"
                        : isActive
                          ? "bg-cyan-400/20 text-cyan-200"
                          : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {hasPaidAccess ? tab.badge : "PAID"}
                  </span>
                </button>
              );
            })}

            <div className="h-5 w-px bg-slate-800 mx-1 shrink-0" />

            {PUBLIC_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-mono flex items-center gap-2 whitespace-nowrap border transition cursor-pointer ${
                    isActive
                      ? "bg-emerald-500/15 text-emerald-200 border-emerald-400/50"
                      : "bg-transparent text-slate-300 border-transparent hover:bg-slate-900/80 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        {loadingSession ? (
          <div className="h-64 flex items-center justify-center font-mono text-xs text-slate-400">
            Verifying Zero-Trust PQC session &amp; license status...
          </div>
        ) : activeTab === "pricing" ? (
          <PricingPlansView />
        ) : activeTab === "support" ? (
          <CustomerSupportView defaultEmail={user?.email} />
        ) : showPaywallGate ? (
          /* STRICT PAID SUBSCRIPTION & AUTHENTICATION GATE */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Platform Value & Strict Paywall Notice */}
            <div className="lg:col-span-7 space-y-5">
              <div className="panel-card rounded-2xl p-6 border-cyan-500/25 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-mono">
                  <Lock className="w-3.5 h-3.5" />
                  PAID SUBSCRIPTION REQUIRED FOR COMMAND DECK ACCESS
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                  Quantum-Safe, Disruption-Tolerant Command &amp; Formal Verification Platform
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  NullMesh Defense v2 protects mission-critical autonomous fleets,
                  defense networks, and sovereign infrastructure with deterministic
                  CDT Formal Verification, NIST FIPS 203/204 Post-Quantum
                  Cryptography, BB84 QBER Eavesdropper Failover, HF/STANAG 5066
                  survival routing, Sudarshan BFT+CRDT consensus, and Zero-Trust
                  PQC CyberSOC.
                </p>

                {/* Direct Stripe Checkout Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-emerald-300">
                        TACTICAL COMMAND
                      </span>
                      <span className="font-mono text-sm font-bold text-white">
                        $12,500/mo
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Up to 50 live edge nodes · Full CDT Verifier · ML-KEM-768 DTN
                      Vault · HF/STANAG 5066 Fallback.
                    </p>
                    <a
                      href={STRIPE_TACTICAL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 px-3 rounded-lg text-xs font-mono font-semibold bg-emerald-500/20 text-emerald-100 border border-emerald-400/50 hover:bg-emerald-500/30 transition flex items-center justify-center gap-1.5"
                    >
                      Pay via Stripe ($12,500/mo)
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950/80 border border-cyan-500/40 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-cyan-300">
                        ENTERPRISE MULTI-DOMAIN
                      </span>
                      <span className="font-mono text-sm font-bold text-white">
                        $45,000/mo
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Up to 500 live nodes · Optical QKD Failover · Sudarshan BFT
                      Quorum · FIPS 140-3 HSM · 24/7 Support.
                    </p>
                    <a
                      href={STRIPE_ENTERPRISE}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 px-3 rounded-lg text-xs font-mono font-semibold bg-cyan-500/25 text-cyan-100 border border-cyan-400/60 hover:bg-cyan-500/35 transition flex items-center justify-center gap-1.5"
                    >
                      Pay via Stripe ($45,000/mo)
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs font-mono text-slate-400">
                  <span>
                    Customer Support:{" "}
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="text-cyan-300 hover:underline"
                    >
                      {SUPPORT_EMAIL}
                    </a>
                  </span>
                  <button
                    onClick={() => setActiveTab("pricing")}
                    className="text-cyan-300 hover:underline cursor-pointer"
                  >
                    Compare All Plans &amp; TCO Estimator →
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Sign In / Sign Up / Forgot Password OR License Activation */}
            <div className="lg:col-span-5">
              {!user ? (
                <div className="panel-card rounded-2xl p-6 border-cyan-500/35 space-y-4">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-widest text-cyan-400">
                      Zero-Trust Commander Authentication
                    </div>
                    <h2 className="text-lg font-bold text-white mt-0.5">
                      {authMode === "signin"
                        ? "Secure Commander Sign In"
                        : authMode === "signup"
                          ? "Create Commander Account"
                          : "Reset Forgotten Password"}
                    </h2>
                  </div>

                  {/* Mode Switcher */}
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800">
                    {(
                      [
                        { id: "signin", label: "Sign In" },
                        { id: "signup", label: "Sign Up" },
                        { id: "forgot", label: "Forgot Pass" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setAuthMode(m.id);
                          setAuthError(null);
                          setAuthSuccess(null);
                          setResetLinkPath(null);
                        }}
                        className={`py-1.5 rounded text-xs font-mono transition cursor-pointer ${
                          authMode === m.id
                            ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                    <div>
                      <label className="text-[11px] font-mono text-slate-400 block mb-1">
                        Registered Email ID
                      </label>
                      <input
                        type="email"
                        required
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="commander@defense.gov"
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:border-cyan-400 outline-none"
                      />
                    </div>

                    {authMode === "signup" && (
                      <div>
                        <label className="text-[11px] font-mono text-slate-400 block mb-1">
                          Secure Mobile Number (MFA)
                        </label>
                        <input
                          type="text"
                          value={mobileInput}
                          onChange={(e) => setMobileInput(e.target.value)}
                          placeholder="+1 (555) 000-0000"
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:border-cyan-400 outline-none"
                        />
                      </div>
                    )}

                    {authMode !== "forgot" && (
                      <div>
                        <label className="text-[11px] font-mono text-slate-400 block mb-1">
                          Password
                        </label>
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:border-cyan-400 outline-none"
                        />
                      </div>
                    )}

                    {authMode === "signup" && (
                      <div>
                        <label className="text-[11px] font-mono text-slate-400 block mb-1">
                          Confirm Password
                        </label>
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={confirmPasswordInput}
                          onChange={(e) => setConfirmPasswordInput(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:border-cyan-400 outline-none"
                        />
                      </div>
                    )}

                    {authError && (
                      <div className="p-2.5 rounded-lg bg-rose-950/35 border border-rose-500/40 text-xs font-mono text-rose-200">
                        {authError}
                      </div>
                    )}

                    {authSuccess && (
                      <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-500/40 text-xs font-mono text-emerald-200 space-y-2">
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>{authSuccess}</span>
                        </div>
                        {resetLinkPath && (
                          <Link
                            href={resetLinkPath}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 hover:bg-cyan-500/30 transition font-semibold"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            Open Update Password Link →
                          </Link>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full py-2.5 rounded-lg text-xs font-mono font-semibold bg-cyan-500/25 text-cyan-100 border border-cyan-400/50 hover:bg-cyan-500/35 disabled:opacity-40 transition cursor-pointer"
                    >
                      {authBusy
                        ? "Processing..."
                        : authMode === "signin"
                          ? "Authenticate Credentials"
                          : authMode === "signup"
                            ? "Create Account"
                            : "Send Update Password Link"}
                    </button>

                    {authMode === "signin" && (
                      <div className="text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode("forgot");
                            setAuthError(null);
                            setAuthSuccess(null);
                          }}
                          className="text-[11px] font-mono text-cyan-300 hover:underline cursor-pointer"
                        >
                          Forgot Password? Get Update Link
                        </button>
                      </div>
                    )}
                  </form>
                </div>
              ) : (
                /* Signed in, UNPAID — Strict License Activation Gate */
                <div className="panel-card rounded-2xl p-6 border-amber-500/40 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-300">
                    <Lock className="w-4 h-4" />
                    Step 2: Paid License Activation Required
                  </div>
                  <h2 className="text-lg font-bold text-white">
                    Unlock NullMesh Command Deck
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Signed in as <strong className="text-cyan-300">{user.email}</strong>.
                    Your account currently has{" "}
                    <strong className="text-amber-300">NO ACTIVE PAID PLAN</strong>.
                    Complete Stripe Checkout on the left, then enter your signed
                    institutional license key below to unlock all 6 defense modules.
                  </p>

                  <form onSubmit={handleActivateLicense} className="space-y-3">
                    <div>
                      <label className="text-[11px] font-mono text-slate-400 block mb-1">
                        Verified Payment License Key
                      </label>
                      <input
                        type="text"
                        required
                        value={licenseInput}
                        onChange={(e) => setLicenseInput(e.target.value)}
                        placeholder="NMD-ENT-XXXX-XXXXXXXX"
                        className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-white uppercase focus:border-cyan-400 outline-none"
                      />
                    </div>

                    {licenseError && (
                      <div className="p-2.5 rounded-lg bg-rose-950/35 border border-rose-500/40 text-xs font-mono text-rose-200">
                        {licenseError}
                      </div>
                    )}
                    {licenseSuccess && (
                      <div className="p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/40 text-xs font-mono text-emerald-200">
                        {licenseSuccess}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={licenseBusy}
                      className="w-full py-2.5 rounded-lg text-xs font-mono font-semibold bg-emerald-500/25 text-emerald-100 border border-emerald-400/50 hover:bg-emerald-500/35 disabled:opacity-40 transition cursor-pointer flex items-center justify-center gap-2"
                    >
                      <KeyRound className="w-4 h-4" />
                      {licenseBusy
                        ? "Verifying HMAC License..."
                        : "Verify & Unlock Command Deck"}
                    </button>
                  </form>

                  <div className="pt-3 border-t border-slate-800 text-[11px] font-mono text-slate-400">
                    Already paid via Stripe? Email your receipt to{" "}
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="text-cyan-300 hover:underline"
                    >
                      {SUPPORT_EMAIL}
                    </a>{" "}
                    for immediate key issuance.
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* PAID ACTIVE COMMAND DECK — ALL 6 ENGINEERING MODULES UNLOCKED */
          <>
            {activeTab === "topology" && <CommandTopologyView />}
            {activeTab === "cdt" && <CDTVerifierView />}
            {activeTab === "pqc" && <PQCVaultView />}
            {activeTab === "bb84" && <BB84QkdView />}
            {activeTab === "sudarshan" && <SudarshanGridView />}
            {activeTab === "cybersoc" && <PQCCyberSocView />}
          </>
        )}
      </main>

      {/* Footer with Official Customer Support */}
      <footer className="border-t border-slate-800/80 bg-[#050810]/90 py-3 px-6">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
          <span>
            NULLMESH DEFENSE v2 — Apollo AI Global · PQC FIPS 203/204 + CDT Formal Verification + BB84 QBER + CRDT
          </span>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="text-cyan-400 hover:underline flex items-center gap-1.5"
          >
            <Mail className="w-3.5 h-3.5" />
            Customer Support: {SUPPORT_EMAIL}
          </a>
        </div>
      </footer>
    </div>
  );
}
