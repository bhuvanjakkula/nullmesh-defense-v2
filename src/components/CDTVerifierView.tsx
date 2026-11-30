"use client";

import React, { useMemo, useState } from "react";
import {
  AlertOctagon,
  CheckCircle2,
  GitBranch,
  Layers,
  Play,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  ALL_INVARIANTS,
  SCENARIO_PRESETS,
  repairCostSearch,
  runCdt,
  type IntentContract,
  type RepairResult,
} from "@/lib/cdt-engine";

export default function CDTVerifierView() {
  const [presetId, setPresetId] = useState<string>(SCENARIO_PRESETS[0].id);
  const preset = useMemo(
    () => SCENARIO_PRESETS.find((p) => p.id === presetId) ?? SCENARIO_PRESETS[0],
    [presetId]
  );

  const [contracts, setContracts] = useState<IntentContract[]>(preset.contracts);
  const [repair, setRepair] = useState<RepairResult | null>(null);
  const [appliedRepair, setAppliedRepair] = useState<boolean>(false);

  const selectPreset = (id: string) => {
    const next = SCENARIO_PRESETS.find((p) => p.id === id) ?? SCENARIO_PRESETS[0];
    setPresetId(next.id);
    setContracts(next.contracts);
    setRepair(null);
    setAppliedRepair(false);
  };

  const activeInvariants = useMemo(
    () => preset.invariantIds.map((id) => ALL_INVARIANTS[id]).filter(Boolean),
    [preset]
  );

  const result = useMemo(
    () => runCdt(contracts, activeInvariants, preset.t0, preset.tEnd),
    [contracts, activeInvariants, preset.t0, preset.tEnd]
  );

  const handleSynthesizeRepair = () => {
    const found = repairCostSearch(
      contracts,
      activeInvariants,
      preset.t0,
      preset.tEnd,
      preset.hTarget,
      preset.fallbackTime
    );
    setRepair(found);
  };

  const handleApplyRepair = () => {
    if (!repair) return;
    setContracts(repair.patchedContracts);
    setAppliedRepair(true);
  };

  const maxWorlds = Math.max(...result.ticks.map((t) => t.worldCount), 1);

  return (
    <div className="space-y-5">
      {/* Intro & Scenario Picker */}
      <div className="panel-card rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-400">
              <GitBranch className="w-4 h-4" />
              Formal Verification Engine — NULLMESH v0 Parity + Extended Invariants
            </div>
            <h2 className="text-xl font-semibold text-white mt-1">
              Consequential Divergence Time (CDT) &amp; Minimum-Cost Repair Synthesis
            </h2>
            <p className="text-sm text-slate-400 mt-1 max-w-3xl">
              Measures the exact tick <code className="text-cyan-300">t*</code> when
              independently admissible fallback policies of disconnected autonomous
              agents cease to guarantee safety invariants across the Cartesian world
              set <code className="text-cyan-300">W(t)</code>—then synthesizes the
              minimum-cost deletion-only contract patch.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={handleSynthesizeRepair}
              disabled={result.tStar === null}
              className="px-3.5 py-2 rounded-lg text-xs font-mono font-semibold bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 hover:bg-cyan-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer flex items-center gap-1.5"
            >
              <Wrench className="w-3.5 h-3.5" />
              Synthesize Optimal Repair
            </button>
            <button
              onClick={() => selectPreset(preset.id)}
              className="px-3 py-2 rounded-lg text-xs font-mono bg-slate-800/80 text-slate-300 border border-slate-700 hover:bg-slate-800 transition cursor-pointer"
            >
              Reset Scenario
            </button>
          </div>
        </div>

        {/* Scenario Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 mt-4">
          {SCENARIO_PRESETS.map((p) => {
            const active = p.id === preset.id;
            return (
              <button
                key={p.id}
                onClick={() => selectPreset(p.id)}
                className={`text-left p-3.5 rounded-lg border transition cursor-pointer ${
                  active
                    ? "bg-cyan-500/12 border-cyan-400/50 shadow-[0_0_20px_rgba(34,211,238,0.12)]"
                    : "bg-slate-950/60 border-slate-800 hover:border-slate-700"
                }`}
              >
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
                  {p.domain}
                </div>
                <div className="text-sm font-semibold text-white mt-0.5">
                  {p.title}
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {p.invariantIds.map((inv) => (
                    <span
                      key={inv}
                      className="px-1.5 py-0.5 rounded bg-slate-900 text-[10px] font-mono text-slate-300 border border-slate-700"
                    >
                      {inv}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          className={`panel-card rounded-xl p-4 ${
            result.tStar === null ? "glow-emerald" : "glow-rose"
          }`}
        >
          <div className="text-[11px] font-mono text-slate-400">
            COORDINATION STATUS
          </div>
          <div className="flex items-center gap-2 mt-1.5">
            {result.tStar === null ? (
              <>
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <span className="text-lg font-bold text-emerald-300 font-mono">
                  GUARANTEED
                </span>
              </>
            ) : (
              <>
                <AlertOctagon className="w-5 h-5 text-rose-400" />
                <span className="text-lg font-bold text-rose-300 font-mono">
                  BROKEN AT t*={result.tStar}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="panel-card rounded-xl p-4">
          <div className="text-[11px] font-mono text-slate-400">
            COHERENCE HORIZON (H)
          </div>
          <div className="text-2xl font-bold text-white font-mono mt-1">
            {result.horizon === null ? "OPEN (∞)" : `${result.horizon} ticks`}
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            Evaluated t={preset.t0}..{preset.tEnd}
          </div>
        </div>

        <div className="panel-card rounded-xl p-4">
          <div className="text-[11px] font-mono text-slate-400">
            FIRST VIOLATED INVARIANTS
          </div>
          <div className="text-lg font-bold text-amber-300 font-mono mt-1.5">
            {result.firstViolated.length > 0
              ? result.firstViolated.join(", ")
              : "NONE"}
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            {activeInvariants.length} active safety rules
          </div>
        </div>

        <div className="panel-card rounded-xl p-4">
          <div className="text-[11px] font-mono text-slate-400">
            PEAK WORLD SPACE |W(t)|
          </div>
          <div className="text-2xl font-bold text-cyan-300 font-mono mt-1">
            {maxWorlds} worlds
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            Cartesian belief product
          </div>
        </div>
      </div>

      {/* Main Split: World-Space Timeline + Contracts & Repair */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 space-y-5">
          {/* Explanation + Counterexample Witness */}
          <div className="panel-card rounded-xl p-4 space-y-3">
            <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Formal Verification Verdict
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">
              {result.explanation}
            </p>
            {result.causeWorld && (
              <div className="bg-rose-950/30 border border-rose-500/30 rounded-lg p-3">
                <div className="text-[11px] font-mono uppercase text-rose-300 mb-1.5">
                  Deterministic Violating Witness Assignment (t*={result.tStar})
                </div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(result.causeWorld).map(([agent, action]) => (
                    <span
                      key={agent}
                      className="px-2.5 py-1 rounded bg-slate-950/80 border border-rose-500/30 font-mono text-xs text-rose-200"
                    >
                      <strong className="text-white">{agent}</strong> → {action}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Tick-by-tick World Explosion Bar Chart */}
          <div className="panel-card rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-cyan-400" />
                Tick-by-Tick Reachable Worlds |W(t)| &amp; Guarantee Boundary
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Green = Guaranteed · Red = Violation Exists
              </span>
            </div>
            <div className="flex items-end gap-1.5 h-44 pt-4 pb-1 px-1 bg-slate-950/60 rounded-lg border border-slate-800/80 overflow-x-auto">
              {result.ticks.map((tick) => {
                const heightPct = Math.max(
                  14,
                  Math.round((tick.worldCount / maxWorlds) * 100)
                );
                return (
                  <div
                    key={tick.t}
                    className="flex-1 min-w-[26px] flex flex-col items-center justify-end h-full group"
                    title={`t=${tick.t}: ${tick.worldCount} worlds (${
                      tick.guaranteed
                        ? "Guaranteed"
                        : `Violated: ${tick.violatedInvariants.join(", ")}`
                    })`}
                  >
                    <span className="text-[10px] font-mono text-slate-400 mb-1">
                      {tick.worldCount}
                    </span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[26px] rounded-t transition-all ${
                        tick.guaranteed
                          ? "bg-emerald-500/75 group-hover:bg-emerald-400"
                          : "bg-rose-500/85 group-hover:bg-rose-400"
                      }`}
                    />
                    <span className="text-[10px] font-mono text-slate-500 mt-1">
                      {tick.t}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Agent Intent Contracts & Repair Output */}
        <div className="space-y-4">
          <div className="panel-card rounded-xl p-4 space-y-3">
            <div className="text-xs font-mono uppercase tracking-wider text-cyan-400">
              Agent Intent Contracts
            </div>
            <p className="text-xs text-slate-400">{preset.problemStatement}</p>
            <div className="space-y-2.5">
              {contracts.map((c) => (
                <div
                  key={c.agent}
                  className="bg-slate-950/70 border border-slate-800 rounded-lg p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-white">
                      {c.agent}
                    </span>
                    <span className="text-[11px] text-slate-400">{c.role}</span>
                  </div>
                  <div className="mt-2 space-y-1">
                    {Object.entries(c.schedule).map(([tick, actions]) => (
                      <div
                        key={tick}
                        className="flex items-start gap-2 text-[11px] font-mono"
                      >
                        <span className="text-cyan-400 shrink-0">t≥{tick}:</span>
                        <span className="text-slate-300">
                          {"{"}
                          {actions.join(", ")}
                          {"}"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {repair && (
            <div className="panel-card rounded-xl p-4 border-emerald-500/40 bg-emerald-950/15 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  Minimal-Cost Repair Synthesized
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 font-mono text-xs">
                  Cost = {repair.cost}
                </span>
              </div>
              <div className="text-xs font-mono text-slate-300 space-y-1">
                <div>
                  <span className="text-slate-500">Broken:</span>{" "}
                  <span className="text-rose-300">{repair.brokenInvariant}</span>
                </div>
                <div>
                  <span className="text-slate-500">Restored Horizon:</span>{" "}
                  <span className="text-emerald-300">
                    {repair.restoredHorizon} ticks (OPEN)
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase text-slate-400">
                  Dropped Admissible Fallback Actions
                </div>
                {repair.droppedActions.map((d, i) => (
                  <div
                    key={i}
                    className="px-2.5 py-1.5 rounded bg-slate-950/80 border border-emerald-500/25 font-mono text-xs text-emerald-200"
                  >
                    − {d.agent} / {d.action} @ t={d.t}
                  </div>
                ))}
              </div>
              {!appliedRepair ? (
                <button
                  onClick={handleApplyRepair}
                  className="w-full py-2 rounded-lg text-xs font-mono font-semibold bg-emerald-500/25 text-emerald-100 border border-emerald-400/50 hover:bg-emerald-500/35 transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  Apply Patch &amp; Re-Verify Horizon
                </button>
              ) : (
                <div className="text-xs font-mono text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Patch applied — Coordination guaranteed across entire interval!
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
