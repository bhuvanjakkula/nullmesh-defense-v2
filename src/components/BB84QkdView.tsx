"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Atom,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { runBB84Simulation } from "@/lib/bb84-qkd";

export default function BB84QkdView() {
  const [photonCount, setPhotonCount] = useState(1024);
  const [eveRate, setEveRate] = useState(0); // 0..100%
  const [channelNoise, setChannelNoise] = useState(1.5); // 0..15%
  const [seed, setSeed] = useState(2026);

  const sim = useMemo(
    () =>
      runBB84Simulation({
        photonCount,
        eveInterceptRate: eveRate / 100,
        channelNoise: channelNoise / 100,
        seed,
      }),
    [photonCount, eveRate, channelNoise, seed]
  );

  const qberBarPct = Math.min(100, Math.round((sim.qberPercent / 35) * 100));
  const thresholdBarPct = Math.round((11 / 35) * 100);

  return (
    <div className="space-y-5">
      <div className="panel-card rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-400">
            <Atom className="w-4 h-4" />
            BB84 Quantum Key Distribution &amp; Real-Time QBER Intrusion Monitor
          </div>
          <h2 className="text-xl font-semibold text-white mt-1">
            Physical Eavesdropper Detection &amp; Automated PQC Failover
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Simulates photon-by-photon BB84 quantum key distribution across optical
            links. Dial up Eve&apos;s intercept-resend rate to observe QBER crossing
            the <strong className="text-rose-300">11.0% Shor-Preskill bound</strong>,
            triggering immediate QKD abort and automatic failover to ML-KEM-768
            Tactical RF transport.
          </p>
        </div>
        <button
          onClick={() => setSeed((s) => s + 17)}
          className="px-3.5 py-2 rounded-lg text-xs font-mono bg-cyan-500/15 text-cyan-200 border border-cyan-400/40 hover:bg-cyan-500/25 transition cursor-pointer flex items-center gap-1.5 self-start"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Re-Emit Photon Pulse
        </button>
      </div>

      {/* Controls + Live QBER Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="panel-card rounded-xl p-5 space-y-4">
          <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Quantum Channel Parameters
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono mb-1">
              <span className="text-slate-300">Eve Intercept-Resend Rate</span>
              <span
                className={
                  eveRate > 35 ? "text-rose-400 font-bold" : "text-cyan-300"
                }
              >
                {eveRate}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={eveRate}
              onChange={(e) => setEveRate(Number(e.target.value))}
              className="w-full accent-rose-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono mb-1">
              <span className="text-slate-300">Optical Depolarization Noise</span>
              <span className="text-amber-300">{channelNoise.toFixed(1)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={15}
              step={0.5}
              value={channelNoise}
              onChange={(e) => setChannelNoise(Number(e.target.value))}
              className="w-full accent-amber-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono mb-1">
              <span className="text-slate-300">Pulse Length (Photons)</span>
              <span className="text-cyan-300">{photonCount}</span>
            </div>
            <input
              type="range"
              min={256}
              max={4096}
              step={256}
              value={photonCount}
              onChange={(e) => setPhotonCount(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>
        </div>

        {/* Live QBER Telemetry & Automated Failover */}
        <div className="lg:col-span-2 panel-card rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {sim.posture === "QKD_SECURE" ? (
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              ) : sim.posture === "QKD_ELEVATED_NOISE" ? (
                <AlertTriangle className="w-5 h-5 text-amber-400" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-rose-400" />
              )}
              <span className="font-mono text-sm font-bold text-white">
                {sim.posture.replaceAll("_", " ")}
              </span>
            </div>
            <span
              className={`px-2.5 py-1 rounded text-xs font-mono font-semibold border ${
                sim.activeTransport === "OPTICAL_QKD_HYBRID"
                  ? "bg-cyan-500/15 text-cyan-300 border-cyan-400/40"
                  : "bg-rose-500/15 text-rose-300 border-rose-400/40"
              }`}
            >
              ACTIVE TRANSPORT: {sim.activeTransport}
            </span>
          </div>

          {/* QBER Progress Meter with 11% Shor-Preskill Marker */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-400">
                Measured Quantum Bit Error Rate (QBER)
              </span>
              <span
                className={`text-base font-bold ${
                  sim.qberPercent >= 11
                    ? "text-rose-400"
                    : sim.qberPercent >= 5
                      ? "text-amber-300"
                      : "text-emerald-400"
                }`}
              >
                {sim.qberPercent}%{" "}
                <span className="text-[11px] text-slate-500 font-normal">
                  (Threshold: 11.0%)
                </span>
              </span>
            </div>
            <div className="relative h-4 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
              <div
                style={{ width: `${qberBarPct}%` }}
                className={`h-full transition-all duration-300 ${
                  sim.qberPercent >= 11
                    ? "bg-rose-500"
                    : sim.qberPercent >= 5
                      ? "bg-amber-400"
                      : "bg-emerald-500"
                }`}
              />
              <div
                style={{ left: `${thresholdBarPct}%` }}
                className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_#fff]"
                title="11% Shor-Preskill Theoretical Security Bound"
              />
            </div>
          </div>

          <p className="text-xs text-slate-300 bg-slate-950/70 p-3 rounded-lg border border-slate-800">
            {sim.recommendation}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="bg-slate-950/60 p-2.5 rounded border border-slate-800">
              <div className="text-slate-500 text-[10px]">SIFTED BITS</div>
              <div className="text-white font-semibold mt-0.5">
                {sim.siftedLength} / {sim.totalPhotons}
              </div>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded border border-slate-800">
              <div className="text-slate-500 text-[10px]">SIFTED ERRORS</div>
              <div className="text-rose-300 font-semibold mt-0.5">
                {sim.errorCount} bits
              </div>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded border border-slate-800">
              <div className="text-slate-500 text-[10px]">KEY EFFICIENCY</div>
              <div className="text-cyan-300 font-semibold mt-0.5">
                {sim.keyRateEfficiencyPercent}%
              </div>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded border border-slate-800">
              <div className="text-slate-500 text-[10px]">FINAL QKD KEY</div>
              <div className="text-emerald-300 font-semibold mt-0.5 truncate">
                {sim.amplifiedKeyHex ? `0x${sim.amplifiedKeyHex.slice(0, 10)}…` : "ABORTED"}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Photon-by-Photon Quantum Transcript */}
      <div className="panel-card rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-cyan-400" />
            Photon-by-Photon Basis &amp; Sifting Telemetry (First 24 Photons)
          </span>
          <span className="text-[11px] font-mono text-slate-500">
            Red = Sifted Bit Error Caused by Eve/Noise
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono border-collapse">
            <thead>
              <tr className="text-slate-500 border-b border-slate-800 text-left">
                <th className="py-1.5 px-2">#</th>
                <th className="py-1.5 px-2">Alice Bit</th>
                <th className="py-1.5 px-2">Alice Basis</th>
                <th className="py-1.5 px-2">Eve Tap</th>
                <th className="py-1.5 px-2">Bob Basis</th>
                <th className="py-1.5 px-2">Bob Bit</th>
                <th className="py-1.5 px-2">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {sim.sampleEvents.slice(0, 24).map((ev) => (
                <tr
                  key={ev.index}
                  className={`border-b border-slate-900 ${
                    ev.bitError
                      ? "bg-rose-950/35 text-rose-200"
                      : ev.basesMatch
                        ? "bg-emerald-950/15 text-slate-200"
                        : "text-slate-500"
                  }`}
                >
                  <td className="py-1 px-2">{ev.index}</td>
                  <td className="py-1 px-2">{ev.aliceBit}</td>
                  <td className="py-1 px-2 text-cyan-300">{ev.aliceBasis}</td>
                  <td className="py-1 px-2">
                    {ev.eveIntercepted ? (
                      <span className="text-rose-400">EVE ({ev.eveBasis})</span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="py-1 px-2 text-cyan-300">{ev.bobBasis}</td>
                  <td className="py-1 px-2">{ev.bobBit}</td>
                  <td className="py-1 px-2">
                    {!ev.basesMatch
                      ? "DISCARDED"
                      : ev.bitError
                        ? "QBER ERROR"
                        : "SIFTED KEY"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
