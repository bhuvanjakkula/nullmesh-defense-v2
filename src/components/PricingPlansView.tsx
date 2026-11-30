"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  Calculator,
  Check,
  CreditCard,
  Crown,
  ExternalLink,
  Minus,
  Sparkles,
  Zap,
} from "lucide-react";

type BillingCycle = "monthly" | "annual" | "multiyear";

interface PlanTier {
  id: string;
  name: string;
  tagline: string;
  badge?: string;
  monthlyPrice: number | null; // null = Custom
  stripeUrl?: string;
  nodeLimit: string;
  targetUsers: string;
  highlight?: boolean;
  cta: string;
  features: string[];
}

const PLANS: PlanTier[] = [
  {
    id: "tactical-command",
    name: "Tactical Command",
    tagline:
      "Production quantum-safe, disruption-tolerant coordination for autonomous fleets, emergency command, and regional critical grids.",
    badge: "MISSION READY",
    monthlyPrice: 12500,
    stripeUrl: "https://buy.stripe.com/fZu14fbtIbGd3mL8km2oE1w",
    nodeLimit: "Up to 50 live edge nodes",
    targetUsers: "Autonomous Fleets, Utilities & Tactical Ops",
    cta: "Subscribe via Stripe — $12,500/mo",
    features: [
      "Full CDT formal verification engine + custom safety invariants",
      "Automated minimum-cost deletion-only repair synthesis",
      "Production ML-KEM-768 + ML-DSA-65 + AES-256-GCM DTN vault",
      "HF / STANAG 5066 94% semantic delta fallback bridge",
      "Persistent SQLite / Postgres store-and-forward custody & audit trails",
      "99.95% SLA · Dedicated deployment & integration engineer",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise Multi-Domain",
    tagline:
      "Flagship quantum-resilient command fabric uniting Space Optical ISL, Tactical RF Mesh, HF NVIS, and Sudarshan BFT consensus.",
    badge: "FLAGSHIP",
    monthlyPrice: 45000,
    stripeUrl: "https://buy.stripe.com/3cI14fdBQaC9e1p0RU2oE1v",
    nodeLimit: "Up to 500 live multi-domain nodes",
    targetUsers: "Defense Primes, Aerospace & National Telecom",
    highlight: true,
    cta: "Subscribe via Stripe — $45,000/mo",
    features: [
      "Everything in Tactical Command",
      "Live Optical QKD transceiver & automated 11% QBER failover",
      "Multi-region Sudarshan Chakra CRDT + Byzantine node quarantine",
      "FIPS 140-3 Level 3 HSM key custody & automatic epoch ratcheting",
      "Zero-Trust Commander RBAC, hardware MFA & SIEM compliance export",
      "99.99% SLA · 24/7 Mission-Critical War-Room Engineering Support",
    ],
  },
  {
    id: "sovereign",
    name: "Sovereign / Air-Gapped",
    tagline:
      "100% air-gapped national defense & classified enclave deployment with custom waveform adapters and full sovereign control.",
    badge: "AIR-GAPPED SCIF",
    monthlyPrice: null,
    nodeLimit: "Unlimited nodes, theatres & enclaves",
    targetUsers: "Ministries of Defense & Sovereign Infrastructure",
    cta: "Engage Sovereign Architecture Team",
    features: [
      "Everything in Enterprise Multi-Domain",
      "100% air-gapped on-premise / SCIF deployment (zero external telemetry)",
      "Embedded formal-verification & post-quantum cryptography specialists",
      "Custom Optical ISL, LEO constellation & military SDR adapters",
      "Full source-code escrow & Common Criteria / FIPS audit package",
      "Bespoke multi-year sovereign SLA & strict national data residency",
    ],
  },
];

const MATRIX_ROWS: Array<{
  capability: string;
  tactical: string | boolean;
  enterprise: string | boolean;
  sovereign: string | boolean;
}> = [
  {
    capability: "Active Multi-Domain Edge & Relay Nodes",
    tactical: "Up to 50",
    enterprise: "Up to 500",
    sovereign: "Unlimited",
  },
  {
    capability: "CDT Formal Verification & Optimal Repair Synthesis",
    tactical: "Full + Custom Invariants",
    enterprise: "Full + Continuous CI Proofs",
    sovereign: "Dedicated Formal Verification Team",
  },
  {
    capability: "Hybrid PQC (ML-KEM-768 + ML-DSA-65 + AES-256-GCM)",
    tactical: true,
    enterprise: true,
    sovereign: true,
  },
  {
    capability: "HF / STANAG 5066 94% Semantic Delta Fallback",
    tactical: true,
    enterprise: true,
    sovereign: "Custom Military Waveforms",
  },
  {
    capability: "Live BB84 QKD Hardware Telemetry & 11% QBER Failover",
    tactical: "Add-on",
    enterprise: true,
    sovereign: true,
  },
  {
    capability: "Sudarshan Chakra CRDT + Byzantine Quarantine",
    tactical: "Up to 50 nodes",
    enterprise: "Multi-Region BFT Quorum",
    sovereign: "Global / Air-Gapped Enclaves",
  },
  {
    capability: "FIPS 140-3 Level 3 HSM Custody & Zero-Trust RBAC",
    tactical: "RBAC + Add-on HSM",
    enterprise: true,
    sovereign: true,
  },
  {
    capability: "100% Air-Gapped SCIF Deployment & Source Escrow",
    tactical: false,
    enterprise: "Optional",
    sovereign: true,
  },
];

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`;
}

export default function PricingPlansView() {
  const [billing, setBilling] = useState<BillingCycle>("monthly");
  const [nodeCount, setNodeCount] = useState<number>(150);
  const [addonQkd, setAddonQkd] = useState<boolean>(true);
  const [addonHfBridge, setAddonHfBridge] = useState<boolean>(true);
  const [addonHsm, setAddonHsm] = useState<boolean>(true);
  const [selectedPlanNotice, setSelectedPlanNotice] = useState<string | null>(
    null
  );

  const discountMultiplier =
    billing === "monthly" ? 1 : billing === "annual" ? 0.83 : 0.72;

  const estimate = useMemo(() => {
    let baseMonthly = 12500;
    let recommendedTier = "Tactical Command";

    if (nodeCount > 500) {
      recommendedTier = "Sovereign / Air-Gapped";
      baseMonthly = 100000 + (nodeCount - 500) * 95;
    } else if (nodeCount > 50 || (addonQkd && addonHsm)) {
      recommendedTier = "Enterprise Multi-Domain";
      baseMonthly = 45000 + Math.max(0, nodeCount - 150) * 110;
    } else {
      recommendedTier = "Tactical Command";
      baseMonthly = 12500 + Math.max(0, nodeCount - 20) * 180;
    }

    const addonsMonthly =
      (addonQkd ? 6500 : 0) + (addonHfBridge ? 3500 : 0) + (addonHsm ? 5000 : 0);
    const netMonthly = Math.round(
      (baseMonthly + addonsMonthly) * discountMultiplier
    );
    const netAnnual = netMonthly * 12;

    return {
      recommendedTier,
      netMonthly,
      netAnnual,
      addonsMonthly,
    };
  }, [nodeCount, addonQkd, addonHfBridge, addonHsm, discountMultiplier]);

  return (
    <div className="space-y-6">
      {/* Header & Billing Cycle Toggle */}
      <div className="panel-card rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-400">
            <CreditCard className="w-4 h-4" />
            NullMesh Defense v2 — Deep-Tech Institutional &amp; Sovereign Licensing
          </div>
          <h2 className="text-xl font-semibold text-white mt-1">
            High-Assurance Commercial, Defense &amp; Sovereign Plans
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Enterprise-grade licensing engineered for mission-critical post-quantum
            security, mathematical CDT formal verification, optical QKD failover,
            and disruption-tolerant multi-domain command.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800 self-start">
          {(
            [
              { id: "monthly", label: "Monthly" },
              { id: "annual", label: "Annual (-17%)" },
              { id: "multiyear", label: "3-Yr Sovereign (-28%)" },
            ] as Array<{ id: BillingCycle; label: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              onClick={() => setBilling(opt.id)}
              className={`px-3 py-1.5 rounded text-xs font-mono transition cursor-pointer ${
                billing === opt.id
                  ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {selectedPlanNotice && (
        <div className="panel-card rounded-xl p-3.5 border-emerald-500/40 bg-emerald-950/20 flex items-center justify-between text-xs font-mono text-emerald-200">
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            {selectedPlanNotice}
          </span>
          <button
            onClick={() => setSelectedPlanNotice(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 3 Institutional Plan Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {PLANS.map((plan) => {
          const computedMonthly =
            plan.monthlyPrice === null
              ? null
              : Math.round(plan.monthlyPrice * discountMultiplier);

          return (
            <div
              key={plan.id}
              className={`panel-card rounded-xl p-6 flex flex-col justify-between relative ${
                plan.highlight
                  ? "border-cyan-400/50 glow-cyan"
                  : "border-slate-800"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase text-slate-400">
                    {plan.targetUsers}
                  </span>
                  {plan.badge && (
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold shrink-0 ${
                        plan.highlight
                          ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40"
                          : "bg-slate-800 text-slate-300 border border-slate-700"
                      }`}
                    >
                      {plan.badge}
                    </span>
                  )}
                </div>

                <h3 className="text-xl font-bold text-white mt-2.5 flex items-center gap-2">
                  {plan.id === "sovereign" ? (
                    <Crown className="w-5 h-5 text-amber-400" />
                  ) : plan.id === "enterprise" ? (
                    <Building2 className="w-5 h-5 text-cyan-400" />
                  ) : (
                    <Zap className="w-5 h-5 text-emerald-400" />
                  )}
                  {plan.name}
                </h3>

                <p className="text-xs text-slate-400 mt-2 min-h-[44px] leading-relaxed">
                  {plan.tagline}
                </p>

                <div className="mt-5 pb-4 border-b border-slate-800">
                  {computedMonthly === null ? (
                    <div>
                      <div className="text-3xl font-bold font-mono text-white">
                        Custom
                      </div>
                      <div className="text-xs font-mono text-amber-300 mt-1">
                        Starts at $1,200,000 / year
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-3xl font-bold font-mono text-white">
                        {formatUsd(computedMonthly)}
                        <span className="text-xs font-normal text-slate-400">
                          {" "}
                          / mo
                        </span>
                      </div>
                      <div className="text-xs font-mono text-cyan-300 mt-1">
                        {billing === "monthly"
                          ? "Billed monthly · Enterprise MSA"
                          : `${formatUsd(computedMonthly * 12)} / year billed annually`}
                      </div>
                    </div>
                  )}
                  <div className="mt-3 inline-block px-2.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300">
                    {plan.nodeLimit}
                  </div>
                </div>

                <ul className="space-y-2.5 mt-5 text-xs text-slate-300">
                  {plan.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {plan.stripeUrl ? (
                <a
                  href={plan.stripeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-6 w-full py-2.5 px-3 rounded-lg text-xs font-mono font-semibold border transition cursor-pointer flex items-center justify-center gap-2 ${
                    plan.highlight
                      ? "bg-cyan-500/25 text-cyan-100 border-cyan-400/60 hover:bg-cyan-500/35"
                      : "bg-emerald-500/20 text-emerald-100 border-emerald-400/50 hover:bg-emerald-500/30"
                  }`}
                >
                  <span>{plan.cta}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              ) : (
                <button
                  onClick={() =>
                    setSelectedPlanNotice(
                      `Selected "${plan.name}" (${billing} billing). Institutional TCO quote updated in the estimator below.`
                    )
                  }
                  className="mt-6 w-full py-2.5 rounded-lg text-xs font-mono font-semibold border transition cursor-pointer bg-slate-900/90 text-slate-200 border-slate-700 hover:border-cyan-500/40"
                >
                  {plan.cta}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Interactive Deployment Cost & Add-on Estimator */}
      <div className="panel-card rounded-xl p-5">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400 mb-4">
          <Calculator className="w-4 h-4" />
          Interactive Institutional TCO &amp; Hardware Add-On Estimator
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-mono mb-1.5">
                <span className="text-slate-300">
                  Deployed Edge / Sensor / Relay Nodes
                </span>
                <span className="text-cyan-300 font-bold">{nodeCount} nodes</span>
              </div>
              <input
                type="range"
                min={10}
                max={1000}
                step={10}
                value={nodeCount}
                onChange={(e) => setNodeCount(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-950/70 border border-slate-800 cursor-pointer text-xs font-mono">
                <input
                  type="checkbox"
                  checked={addonQkd}
                  onChange={(e) => setAddonQkd(e.target.checked)}
                  className="accent-cyan-400"
                />
                <div>
                  <div className="text-slate-200">Optical QKD Adapter</div>
                  <div className="text-[10px] text-slate-500">+$6,500/mo</div>
                </div>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-950/70 border border-slate-800 cursor-pointer text-xs font-mono">
                <input
                  type="checkbox"
                  checked={addonHfBridge}
                  onChange={(e) => setAddonHfBridge(e.target.checked)}
                  className="accent-cyan-400"
                />
                <div>
                  <div className="text-slate-200">HF STANAG-5066 Bridge</div>
                  <div className="text-[10px] text-slate-500">+$3,500/mo</div>
                </div>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-950/70 border border-slate-800 cursor-pointer text-xs font-mono">
                <input
                  type="checkbox"
                  checked={addonHsm}
                  onChange={(e) => setAddonHsm(e.target.checked)}
                  className="accent-cyan-400"
                />
                <div>
                  <div className="text-slate-200">FIPS 140-3 HSM Cluster</div>
                  <div className="text-[10px] text-slate-500">+$5,000/mo</div>
                </div>
              </label>
            </div>
          </div>

          <div className="bg-slate-950/80 border border-cyan-500/30 rounded-xl p-4 space-y-2 font-mono">
            <div className="text-[10px] uppercase text-slate-400">
              Recommended License Tier
            </div>
            <div className="text-base font-bold text-cyan-300">
              {estimate.recommendedTier}
            </div>
            <div className="pt-2 border-t border-slate-800 flex items-baseline justify-between">
              <span className="text-xs text-slate-400">Est. Monthly:</span>
              <span className="text-2xl font-bold text-white">
                {formatUsd(estimate.netMonthly)}
              </span>
            </div>
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-slate-400">Est. Annual Contract:</span>
              <span className="text-emerald-300 font-semibold">
                {formatUsd(estimate.netAnnual)} / yr
              </span>
            </div>
            <div className="text-[10px] text-slate-500 pt-1">
              Includes CDT formal verification, ML-KEM-768 PQC, and{" "}
              {billing === "monthly"
                ? "standard monthly billing"
                : billing === "annual"
                  ? "17% annual contract discount"
                  : "28% 3-year sovereign discount"}
              .
            </div>
          </div>
        </div>
      </div>

      {/* Full Capability Comparison Matrix */}
      <div className="panel-card rounded-xl p-5">
        <div className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-3">
          Institutional Capability Comparison Matrix
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-left text-slate-400">
                <th className="py-2.5 px-3">Capability</th>
                <th className="py-2.5 px-3">Tactical Command</th>
                <th className="py-2.5 px-3 text-cyan-300">Enterprise Multi-Domain</th>
                <th className="py-2.5 px-3 text-amber-300">Sovereign / Air-Gapped</th>
              </tr>
            </thead>
            <tbody>
              {MATRIX_ROWS.map((row) => (
                <tr
                  key={row.capability}
                  className="border-b border-slate-900 hover:bg-slate-900/40"
                >
                  <td className="py-2.5 px-3 text-slate-200">{row.capability}</td>
                  {[row.tactical, row.enterprise, row.sovereign].map((val, idx) => (
                    <td key={idx} className="py-2.5 px-3 text-slate-300">
                      {val === true ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : val === false ? (
                        <Minus className="w-4 h-4 text-slate-600" />
                      ) : (
                        val
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
