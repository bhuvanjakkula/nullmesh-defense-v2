"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Cpu,
  Radio,
  RefreshCw,
  Satellite,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
  Zap,
} from "lucide-react";
import {
  computeAdaptiveRoute,
  createDefaultTopology,
  type LinkStatus,
  type MeshLink,
  type MeshNode,
} from "@/lib/multidomain-router";
import type { BundlePriority } from "@/lib/pqc-dtn";

const STATUS_CYCLE: LinkStatus[] = [
  "ONLINE",
  "DEGRADED",
  "JAMMED",
  "QBER_ABORTED",
  "SEVERED",
];

function linkColor(link: MeshLink, isActivePath: boolean): string {
  if (link.status === "SEVERED") return "#475569";
  if (link.status === "JAMMED" || link.status === "QBER_ABORTED") return "#f43f5e";
  if (link.status === "DEGRADED") return "#f59e0b";
  if (isActivePath) {
    if (link.domain === "OPTICAL_ISL") return "#22d3ee";
    if (link.domain === "TACTICAL_RF") return "#10b981";
    return "#f59e0b";
  }
  return "rgba(148, 163, 184, 0.28)";
}

export default function CommandTopologyView() {
  const initial = useMemo(() => createDefaultTopology(), []);
  const [nodes, setNodes] = useState<MeshNode[]>(initial.nodes);
  const [links, setLinks] = useState<MeshLink[]>(initial.links);
  const [payloadKb, setPayloadKb] = useState<number>(250);
  const [priority, setPriority] = useState<BundlePriority>("FLASH");
  const [custodyQueueCount, setCustodyQueueCount] = useState<number>(0);

  const route = useMemo(
    () =>
      computeAdaptiveRoute({
        nodes,
        links,
        sourceId: "CMD-HQ",
        destId: "EDGE-FWD",
        payloadBytes: payloadKb * 1024,
        priority,
      }),
    [nodes, links, payloadKb, priority]
  );

  const activeLinkIds = useMemo(
    () => new Set(route.pathLinks.map((l) => l.id)),
    [route]
  );

  const cycleLink = (id: string) => {
    setLinks((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        const idx = STATUS_CYCLE.indexOf(l.status);
        const next = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
        return {
          ...l,
          status: next,
          qberPercent:
            next === "QBER_ABORTED"
              ? 18.4
              : l.domain === "OPTICAL_ISL"
                ? 2.0
                : 0,
        };
      })
    );
  };

  const applyFaultPreset = (
    preset: "NOMINAL" | "EVE_OPTICAL" | "EW_JAMMING" | "TOTAL_BLACKOUT"
  ) => {
    const fresh = createDefaultTopology();
    if (preset === "NOMINAL") {
      setNodes(fresh.nodes);
      setLinks(fresh.links);
      setCustodyQueueCount(0);
      return;
    }
    if (preset === "EVE_OPTICAL") {
      setNodes(fresh.nodes);
      setLinks(
        fresh.links.map((l) =>
          l.domain === "OPTICAL_ISL"
            ? { ...l, status: "QBER_ABORTED", qberPercent: 19.2 }
            : l
        )
      );
      return;
    }
    if (preset === "EW_JAMMING") {
      setNodes(fresh.nodes);
      setLinks(
        fresh.links.map((l) =>
          l.domain === "OPTICAL_ISL"
            ? { ...l, status: "SEVERED" }
            : l.domain === "TACTICAL_RF"
              ? { ...l, status: "JAMMED" }
              : l
        )
      );
      return;
    }
    // TOTAL_BLACKOUT
    setNodes(fresh.nodes);
    setLinks(fresh.links.map((l) => ({ ...l, status: "SEVERED" })));
    setCustodyQueueCount((c) => c + 1);
  };

  return (
    <div className="space-y-5">
      {/* Header & Fault Injection Controls */}
      <div className="panel-card rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-400">
              <Satellite className="w-4 h-4" />
              Multi-Domain Adaptive Transport &amp; DTN Custody Router
            </div>
            <h2 className="text-xl font-semibold text-white mt-1">
              Optical ISL → Tactical RF Mesh → HF / STANAG 5066 Fallback
            </h2>
            <p className="text-sm text-slate-400 mt-1 max-w-3xl">
              Click any link in the topology below to inject faults (Degrade, EW Jam,
              QBER Eavesdrop Abort, or Sever) and watch the Dijkstra multi-metric
              router dynamically switch domains, engage Reed-Solomon FEC, and apply
              94% semantic delta compression over 4.8 kbps HF fallback.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => applyFaultPreset("NOMINAL")}
              className="px-3 py-1.5 rounded-lg text-xs font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Nominal All-Domain
            </button>
            <button
              onClick={() => applyFaultPreset("EVE_OPTICAL")}
              className="px-3 py-1.5 rounded-lg text-xs font-mono bg-violet-500/15 text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 transition cursor-pointer flex items-center gap-1.5"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Optical Eve Attack (QBER&gt;11%)
            </button>
            <button
              onClick={() => applyFaultPreset("EW_JAMMING")}
              className="px-3 py-1.5 rounded-lg text-xs font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition cursor-pointer flex items-center gap-1.5"
            >
              <Radio className="w-3.5 h-3.5" />
              EW Jam RF + Cut ISL (HF Fallback)
            </button>
            <button
              onClick={() => applyFaultPreset("TOTAL_BLACKOUT")}
              className="px-3 py-1.5 rounded-lg text-xs font-mono bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 transition cursor-pointer flex items-center gap-1.5"
            >
              <WifiOff className="w-3.5 h-3.5" />
              Full Blackout (DTN Custody)
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: Interactive SVG Topology + Live Route Telemetry */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 panel-card rounded-xl p-4 relative overflow-hidden">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Live Multi-Domain Mesh Canvas (Click Links to Cycle Fault State)
            </span>
            <div className="flex items-center gap-3 text-[11px] font-mono">
              <span className="flex items-center gap-1.5 text-cyan-300">
                <span className="w-2.5 h-0.5 bg-cyan-400 inline-block" /> Optical ISL
              </span>
              <span className="flex items-center gap-1.5 text-emerald-300">
                <span className="w-2.5 h-0.5 bg-emerald-400 inline-block" /> Tactical RF
              </span>
              <span className="flex items-center gap-1.5 text-amber-300">
                <span className="w-2.5 h-0.5 bg-amber-400 inline-block" /> HF STANAG-5066
              </span>
            </div>
          </div>

          <svg
            viewBox="0 0 900 410"
            className="w-full h-auto rounded-lg bg-[#050914] border border-slate-800/80"
          >
            {/* Tier horizontal guide bands */}
            <text x="16" y="34" fill="#38bdf8" fontSize="10" fontFamily="monospace" opacity="0.65">
              SPACE LAYER — OPTICAL ISL + BB84 QKD (10 Gbps)
            </text>
            <line x1="16" y1="138" x2="884" y2="138" stroke="#1e293b" strokeDasharray="4 6" />
            <text x="16" y="158" fill="#10b981" fontSize="10" fontFamily="monospace" opacity="0.65">
              AIR / TACTICAL LAYER — ML-KEM-768 RF MESH (25 Mbps)
            </text>
            <line x1="16" y1="286" x2="884" y2="286" stroke="#1e293b" strokeDasharray="4 6" />
            <text x="16" y="306" fill="#f59e0b" fontSize="10" fontFamily="monospace" opacity="0.65">
              IONOSPHERIC FALLBACK — HF / STANAG 5066 NVIS (4.8 kbps)
            </text>

            {/* Links */}
            {links.map((link) => {
              const from = nodes.find((n) => n.id === link.from)!;
              const to = nodes.find((n) => n.id === link.to)!;
              const isActive = activeLinkIds.has(link.id);
              const stroke = linkColor(link, isActive);
              const mx = (from.x + to.x) / 2;
              const my = (from.y + to.y) / 2;
              const isBroken =
                link.status === "SEVERED" ||
                link.status === "JAMMED" ||
                link.status === "QBER_ABORTED";

              return (
                <g
                  key={link.id}
                  onClick={() => cycleLink(link.id)}
                  className="cursor-pointer group"
                >
                  {/* Wider invisible hit target */}
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke="transparent"
                    strokeWidth={18}
                  />
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={stroke}
                    strokeWidth={isActive ? 3.5 : 2}
                    strokeDasharray={
                      isBroken ? "6 6" : link.domain === "HF_STANAG_5066" ? "8 4" : undefined
                    }
                    opacity={isActive ? 1 : 0.75}
                  />
                  <rect
                    x={mx - 42}
                    y={my - 10}
                    width={84}
                    height={20}
                    rx={4}
                    fill="#0b1222"
                    stroke={stroke}
                    strokeWidth={1}
                  />
                  <text
                    x={mx}
                    y={my + 3}
                    textAnchor="middle"
                    fill={isBroken ? "#fda4af" : isActive ? "#f8fafc" : "#94a3b8"}
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {link.status === "ONLINE"
                      ? link.domain === "OPTICAL_ISL"
                        ? "10G OPT"
                        : link.domain === "TACTICAL_RF"
                          ? "25M RF"
                          : "4.8K HF"
                      : link.status}
                  </text>
                </g>
              );
            })}

            {/* Nodes */}
            {nodes.map((node) => {
              const inPath = route.pathNodes.includes(node.id);
              const border =
                node.tier === "SPACE"
                  ? "#22d3ee"
                  : node.tier === "GROUND_HF"
                    ? "#f59e0b"
                    : node.tier === "COMMAND"
                      ? "#a78bfa"
                      : "#10b981";
              return (
                <g key={node.id}>
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={inPath ? 26 : 22}
                    fill="#09101f"
                    stroke={border}
                    strokeWidth={inPath ? 3 : 1.5}
                  />
                  <text
                    x={node.x}
                    y={node.y + 3}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="9.5"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    {node.id}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + 40}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="10"
                    fontFamily="sans-serif"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right Column: Live Routing & Fragmentation Telemetry */}
        <div className="space-y-4">
          <div className="panel-card rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                <Cpu className="w-4 h-4" />
                Bundle Parameters
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold ${
                  route.reachable
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                }`}
              >
                {route.reachable ? "PATH VERIFIED" : "DTN CUSTODY QUEUED"}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-mono text-slate-300 mb-1">
                  <span>Payload Size</span>
                  <span className="text-cyan-300">{payloadKb} KB</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={2048}
                  step={8}
                  value={payloadKb}
                  onChange={(e) => setPayloadKb(Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </div>

              <div>
                <span className="text-xs font-mono text-slate-400 block mb-1.5">
                  Mission Priority
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(["FLASH", "PRIORITY", "ROUTINE"] as BundlePriority[]).map(
                    (p) => (
                      <button
                        key={p}
                        onClick={() => setPriority(p)}
                        className={`py-1.5 rounded text-xs font-mono border transition cursor-pointer ${
                          priority === p
                            ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/50"
                            : "bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200"
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Computed Route Plan */}
          <div className="panel-card rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-300">
              {route.reachable ? (
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400" />
              )}
              Adaptive Delivery Plan
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/70 p-3 rounded-lg border border-slate-800">
              {route.summary}
            </p>

            <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
              <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                <div className="text-slate-500 text-[10px]">ACTIVE DOMAIN</div>
                <div className="text-cyan-300 font-semibold mt-0.5 truncate">
                  {route.bottleneckDomain}
                </div>
              </div>
              <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                <div className="text-slate-500 text-[10px]">EST. DELIVERY</div>
                <div className="text-emerald-300 font-semibold mt-0.5">
                  {Number.isFinite(route.estimatedTxSeconds)
                    ? `${route.estimatedTxSeconds}s`
                    : "QUEUED (DTN)"}
                </div>
              </div>
              <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                <div className="text-slate-500 text-[10px]">CODED WIRE SIZE</div>
                <div className="text-slate-200 font-semibold mt-0.5">
                  {(route.effectiveBytes / 1024).toFixed(1)} KB
                </div>
              </div>
              <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                <div className="text-slate-500 text-[10px]">DTN FRAGMENTS</div>
                <div className="text-amber-300 font-semibold mt-0.5">
                  {route.fragmentCount} × {route.mtuBytes}B
                </div>
              </div>
            </div>

            <div className="text-[11px] font-mono text-slate-400 space-y-1 pt-1 border-t border-slate-800/80">
              <div className="flex items-center justify-between">
                <span>Codec Policy:</span>
                <span className="text-cyan-300">{route.compressionMode}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Erasure Coding:</span>
                <span className="text-slate-200">{route.reedSolomonScheme}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Custody Vault Queue:</span>
                <span className="text-amber-300 flex items-center gap-1">
                  <Activity className="w-3 h-3" />
                  {route.reachable ? 0 : Math.max(1, custodyQueueCount)} bundle(s)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
