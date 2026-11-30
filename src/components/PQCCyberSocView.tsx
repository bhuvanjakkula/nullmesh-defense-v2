"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Flame,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Siren,
} from "lucide-react";
import {
  advancePqcRatchet,
  evaluateMoscaRisk,
  simulateZeroTrustBlock,
  type AttackType,
  type FirewallEvent,
  type RatchetEpoch,
} from "@/lib/pqc-cybersoc";

export default function PQCCyberSocView() {
  const [shelfLife, setShelfLife] = useState(10);
  const [migrationYears, setMigrationYears] = useState(3);
  const [quantumHorizon, setQuantumHorizon] = useState(11);

  const [epochs, setEpochs] = useState<RatchetEpoch[]>([]);
  const [firewallEvents, setFirewallEvents] = useState<FirewallEvent[]>(() => [
    simulateZeroTrustBlock("CIPHER_DOWNGRADE"),
  ]);

  useEffect(() => {
    void advancePqcRatchet(null, false).then((ep) => setEpochs([ep]));
  }, []);

  const mosca = useMemo(
    () =>
      evaluateMoscaRisk({
        dataShelfLifeYears: shelfLife,
        migrationYears,
        quantumHorizonYears: quantumHorizon,
      }),
    [shelfLife, migrationYears, quantumHorizon]
  );

  const latestEpoch = epochs[0] ?? null;

  const handleRatchet = async () => {
    const wasCompromised = latestEpoch?.compromised ?? false;
    const next = await advancePqcRatchet(latestEpoch, wasCompromised);
    setEpochs((prev) => [next, ...prev].slice(0, 6));
  };

  const handleCompromiseCurrent = () => {
    if (!latestEpoch) return;
    setEpochs((prev) =>
      prev.map((ep, idx) => (idx === 0 ? { ...ep, compromised: true } : ep))
    );
  };

  const handleFireAttack = (type: AttackType) => {
    const ev = simulateZeroTrustBlock(type);
    setFirewallEvents((prev) => [ev, ...prev].slice(0, 8));
  };

  return (
    <div className="space-y-5">
      <div className="panel-card rounded-xl p-5">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-400">
          <ShieldAlert className="w-4 h-4" />
          Zero-Trust PQC CyberSOC — Mosca HNDL Risk · Double-Ratchet PCS · Attack Firewall
        </div>
        <h2 className="text-xl font-semibold text-white mt-1">
          Post-Quantum Cryptographic Agility &amp; Active Intrusion Defense
        </h2>
        <p className="text-sm text-slate-400 mt-1 max-w-3xl">
          Continuously evaluates Harvest-Now-Decrypt-Later (HNDL) exposure using
          Mosca&apos;s Theorem, executes real SHA-256 ML-KEM-768 Double-Ratchet key
          rotations for Post-Compromise Security (PCS), and enforces strict
          zero-trust replay &amp; downgrade defense.
        </p>
      </div>

      {/* Top Grid: Mosca HNDL + Double-Ratchet PCS */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Mosca Theorem Panel */}
        <div className="panel-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-cyan-400">
              1. Mosca&apos;s Theorem Quantum Risk (X + Y &gt; Z)
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                mosca.collapseRisk
                  ? "bg-rose-500/15 text-rose-300 border-rose-500/40"
                  : "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
              }`}
            >
              {mosca.collapseRisk
                ? `HNDL BREACH (${mosca.marginYears} yr)`
                : `SAFE MARGIN (+${mosca.marginYears} yr)`}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs font-mono">
            <div>
              <div className="text-slate-400 mb-1">Shelf Life X: {shelfLife}y</div>
              <input
                type="range"
                min={1}
                max={25}
                value={shelfLife}
                onChange={(e) => setShelfLife(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>
            <div>
              <div className="text-slate-400 mb-1">
                Migration Y: {migrationYears}y
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={migrationYears}
                onChange={(e) => setMigrationYears(Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </div>
            <div>
              <div className="text-slate-400 mb-1">
                CRQC Horizon Z: {quantumHorizon}y
              </div>
              <input
                type="range"
                min={4}
                max={25}
                value={quantumHorizon}
                onChange={(e) => setQuantumHorizon(Number(e.target.value))}
                className="w-full accent-violet-400"
              />
            </div>
          </div>

          <div className="space-y-2">
            {mosca.suites.map((s) => (
              <div
                key={s.suite}
                className="p-2.5 rounded-lg bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-3 text-xs font-mono"
              >
                <div>
                  <div className="text-white font-semibold">{s.suite}</div>
                  <div className="text-[10px] text-slate-400">
                    {s.standard} · {s.recommendation}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] shrink-0 border ${
                    s.hndlRisk === "QUANTUM_SAFE"
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/35"
                      : s.hndlRisk === "CRITICAL"
                        ? "bg-rose-500/15 text-rose-300 border-rose-500/40"
                        : "bg-amber-500/15 text-amber-300 border-amber-500/35"
                  }`}
                >
                  {s.hndlRisk}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Double-Ratchet PQC PCS Panel */}
        <div className="panel-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
              2. ML-KEM-768 Double-Ratchet &amp; Post-Compromise Healing
            </span>
            {latestEpoch && (
              <span className="text-xs font-mono text-slate-400">
                Epoch #{latestEpoch.epoch}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleRatchet}
              className="px-3.5 py-2 rounded-lg text-xs font-mono font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/45 hover:bg-emerald-500/30 transition cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {latestEpoch?.compromised
                ? "Execute ML-KEM-768 PCS Heal Ratchet"
                : "Rotate Ephemeral PQC Key Epoch"}
            </button>
            <button
              onClick={handleCompromiseCurrent}
              disabled={!latestEpoch || latestEpoch.compromised}
              className="px-3.5 py-2 rounded-lg text-xs font-mono font-semibold bg-rose-500/15 text-rose-200 border border-rose-500/40 hover:bg-rose-500/25 disabled:opacity-40 transition cursor-pointer flex items-center gap-1.5"
            >
              <Flame className="w-3.5 h-3.5" />
              Simulate Endpoint Key Leak
            </button>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {epochs.map((ep) => (
              <div
                key={ep.epoch}
                className={`p-3 rounded-lg border text-xs font-mono space-y-1 ${
                  ep.compromised
                    ? "bg-rose-950/30 border-rose-500/50"
                    : ep.healedByPcs
                      ? "bg-emerald-950/25 border-emerald-500/40"
                      : "bg-slate-950/75 border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">
                    EPOCH #{ep.epoch}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded ${
                      ep.compromised
                        ? "bg-rose-500/25 text-rose-200"
                        : ep.healedByPcs
                          ? "bg-emerald-500/25 text-emerald-200"
                          : "bg-cyan-500/15 text-cyan-300"
                    }`}
                  >
                    {ep.compromised
                      ? "COMPROMISED — ROTATE NOW"
                      : ep.healedByPcs
                        ? "PCS HEALED (FORWARD-SAFE)"
                        : "FORWARD-SECRET ACTIVE"}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Chain Key SHA-256:{" "}
                  <span className="text-cyan-300">{ep.chainKeyFingerprint}</span>
                </div>
                <div className="text-[11px] text-slate-500">
                  ML-KEM-768 Encap Digest: {ep.kemCiphertextDigest}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Zero-Trust Attack Defense Harness */}
      <div className="panel-card rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="text-xs font-mono uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Siren className="w-4 h-4" />
            3. Zero-Trust Cryptographic Firewall &amp; Live Attack Defense Harness
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "REPLAY_NONCE", label: "Fire Replay Attack" },
                { id: "CIPHER_DOWNGRADE", label: "Fire RSA Downgrade" },
                { id: "FORGED_ML_DSA", label: "Fire Forged ML-DSA" },
                { id: "BYZANTINE_FLOOD", label: "Fire Byzantine Flood" },
              ] as Array<{ id: AttackType; label: string }>
            ).map((btn) => (
              <button
                key={btn.id}
                onClick={() => handleFireAttack(btn.id)}
                className="px-3 py-1.5 rounded-lg text-xs font-mono bg-rose-500/15 text-rose-200 border border-rose-500/35 hover:bg-rose-500/25 transition cursor-pointer"
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {firewallEvents.map((ev) => (
            <div
              key={ev.id}
              className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-white font-bold">{ev.attackType}</span>
                  <span className="text-cyan-300">[{ev.ruleTriggered}]</span>
                  <span className="text-slate-500">src={ev.sourceIp}</span>
                </div>
                <p className="text-slate-400 text-[11px]">{ev.detail}</p>
              </div>
              <span className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] shrink-0 flex items-center gap-1 self-start sm:self-center">
                <AlertTriangle className="w-3 h-3" />
                {ev.action}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
