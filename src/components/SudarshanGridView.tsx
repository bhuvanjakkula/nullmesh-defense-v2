"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  GitMerge,
  Network,
  PlusCircle,
  ShieldAlert,
  Split,
} from "lucide-react";
import {
  createSudarshanGrid,
  healAndReconcileGrid,
  partitionGrid,
  recordObservation,
  toggleByzantineNode,
  type GridNode,
  type GridReconciliationReport,
} from "@/lib/sudarshan-crdt";

const ISLAND_COLORS: Record<number, string> = {
  0: "#22d3ee",
  1: "#10b981",
  2: "#f59e0b",
  3: "#a78bfa",
};

export default function SudarshanGridView() {
  const [nodes, setNodes] = useState<GridNode[]>(() => createSudarshanGrid());
  const [islandCount, setIslandCount] = useState<1 | 2 | 3>(1);
  const [selectedNodeId, setSelectedNodeId] = useState<string>("SC-N-01");
  const [alertLabel, setAlertLabel] = useState<string>(
    "Low-Altitude Swarm Crossing Sector North"
  );
  const [report, setReport] = useState<GridReconciliationReport | null>(null);

  const selectedNode =
    nodes.find((n) => n.id === selectedNodeId) ?? nodes[0];

  const handlePartition = (count: 1 | 2 | 3) => {
    setIslandCount(count);
    setNodes((prev) => partitionGrid(prev, count));
    setReport(null);
  };

  const handleInjectAlert = () => {
    const trackId = `TRK-${Math.floor(100 + Math.random() * 899)}`;
    setNodes((prev) =>
      recordObservation(
        prev,
        selectedNode.id,
        trackId,
        alertLabel.trim() || "Autonomous Edge Detection",
        selectedNode.byzantine ? "CRITICAL" : "HIGH"
      )
    );
    setReport(null);
  };

  const handleToggleByzantine = () => {
    setNodes((prev) => toggleByzantineNode(prev, selectedNode.id));
    setReport(null);
  };

  const handleHeal = () => {
    const { nodes: healed, report: rep } = healAndReconcileGrid(nodes);
    setNodes(healed);
    setIslandCount(1);
    setReport(rep);
  };

  const allSelectedObs = Object.values(selectedNode.observations);

  return (
    <div className="space-y-5">
      <div className="panel-card rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-400">
            <Network className="w-4 h-4" />
            Sudarshan Chakra Decentralized Saturation Grid — OR-Set CRDT + BFT Quorum
          </div>
          <h2 className="text-xl font-semibold text-white mt-1">
            Partition-Tolerant Edge Sensor Fusion &amp; Byzantine Quarantine
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Split the 12-node sensor ring into 2 or 3 disconnected islands, mark a
            node as compromised (Byzantine), inject detections independently in each
            island, then click <strong className="text-emerald-300">Heal &amp; CRDT Merge</strong>{" "}
            to watch deterministic vector-clock convergence with zero lost alerts and
            automatic quarantine of spoofed nodes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handlePartition(2)}
            className="px-3 py-1.5 rounded-lg text-xs font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition cursor-pointer flex items-center gap-1.5"
          >
            <Split className="w-3.5 h-3.5" />
            Split 2 Islands
          </button>
          <button
            onClick={() => handlePartition(3)}
            className="px-3 py-1.5 rounded-lg text-xs font-mono bg-violet-500/15 text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 transition cursor-pointer flex items-center gap-1.5"
          >
            <Split className="w-3.5 h-3.5" />
            Split 3 Islands
          </button>
          <button
            onClick={handleHeal}
            className="px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/50 hover:bg-emerald-500/30 transition cursor-pointer flex items-center gap-1.5"
          >
            <GitMerge className="w-3.5 h-3.5" />
            Heal &amp; CRDT Merge
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Ring Visualization */}
        <div className="xl:col-span-2 panel-card rounded-xl p-4">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-xs font-mono uppercase text-slate-400">
              12-Node Sudarshan Ring (Click Any Node to Inspect / Mutate)
            </span>
            <span className="text-xs font-mono text-cyan-300">
              Topology: {islandCount === 1 ? "UNIFIED RING" : `${islandCount} PARTITIONED ISLANDS`}
            </span>
          </div>

          <svg
            viewBox="0 0 560 400"
            className="w-full h-auto max-h-[420px] rounded-lg bg-[#050914] border border-slate-800/80"
          >
            {/* Outer reference circle */}
            <circle
              cx={280}
              cy={200}
              r={148}
              fill="none"
              stroke="#1e293b"
              strokeDasharray="4 6"
            />
            <circle
              cx={280}
              cy={200}
              r={68}
              fill="none"
              stroke="#0f172a"
              strokeWidth={1.5}
            />
            <text
              x={280}
              y={196}
              textAnchor="middle"
              fill="#64748b"
              fontSize="10"
              fontFamily="monospace"
            >
              SUDARSHAN GRID
            </text>
            <text
              x={280}
              y={212}
              textAnchor="middle"
              fill="#22d3ee"
              fontSize="11"
              fontWeight="bold"
              fontFamily="monospace"
            >
              {islandCount === 1 ? "CONVERGED" : `${islandCount} ISLANDS`}
            </text>

            {/* Ring & Chord links only between nodes in the same island and not quarantined */}
            {nodes.map((node, i) => {
              const next = nodes[(i + 1) % nodes.length];
              const rad1 = ((node.angleDeg - 90) * Math.PI) / 180;
              const rad2 = ((next.angleDeg - 90) * Math.PI) / 180;
              const x1 = 280 + 148 * Math.cos(rad1);
              const y1 = 200 + 148 * Math.sin(rad1);
              const x2 = 280 + 148 * Math.cos(rad2);
              const y2 = 200 + 148 * Math.sin(rad2);
              const connected =
                node.island === next.island &&
                !node.quarantined &&
                !next.quarantined;

              return (
                <line
                  key={`edge-${node.id}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={
                    connected
                      ? ISLAND_COLORS[node.island] ?? "#22d3ee"
                      : "#334155"
                  }
                  strokeWidth={connected ? 2.5 : 1}
                  strokeDasharray={connected ? undefined : "4 6"}
                  opacity={connected ? 0.8 : 0.35}
                />
              );
            })}

            {/* Nodes */}
            {nodes.map((node) => {
              const rad = ((node.angleDeg - 90) * Math.PI) / 180;
              const cx = 280 + 148 * Math.cos(rad);
              const cy = 200 + 148 * Math.sin(rad);
              const isSelected = node.id === selectedNode.id;
              const obsCount = Object.keys(node.observations).length;
              const stroke = node.byzantine
                ? "#f43f5e"
                : ISLAND_COLORS[node.island] ?? "#22d3ee";

              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 24 : 20}
                    fill={node.quarantined ? "#2a0a14" : "#09101f"}
                    stroke={stroke}
                    strokeWidth={isSelected ? 3.5 : 2}
                  />
                  <text
                    x={cx}
                    y={cy - 2}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="8.5"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    {node.sector}
                  </text>
                  <text
                    x={cx}
                    y={cy + 10}
                    textAnchor="middle"
                    fill={node.byzantine ? "#fda4af" : "#94a3b8"}
                    fontSize="8"
                    fontFamily="monospace"
                  >
                    {node.quarantined
                      ? "QUAR"
                      : node.byzantine
                        ? "BYZ"
                        : `${obsCount} obs`}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Node Inspector & Controls */}
        <div className="space-y-4">
          <div className="panel-card rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold text-white">
                Node {selectedNode.id}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                  selectedNode.byzantine
                    ? "bg-rose-500/15 text-rose-300 border-rose-500/40"
                    : "bg-cyan-500/15 text-cyan-300 border-cyan-500/40"
                }`}
              >
                {selectedNode.quarantined
                  ? "QUARANTINED"
                  : selectedNode.byzantine
                    ? "COMPROMISED (BYZANTINE)"
                    : `ISLAND ${selectedNode.island}`}
              </span>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                Sensor Detection Event
              </label>
              <input
                value={alertLabel}
                onChange={(e) => setAlertLabel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:border-cyan-400 outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleInjectAlert}
                className="py-2 rounded-lg text-xs font-mono font-semibold bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 hover:bg-cyan-500/30 transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Emit Alert
              </button>
              <button
                onClick={handleToggleByzantine}
                className="py-2 rounded-lg text-xs font-mono font-semibold bg-rose-500/15 text-rose-200 border border-rose-500/40 hover:bg-rose-500/25 transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                {selectedNode.byzantine ? "Restore Honest" : "Mark Byzantine"}
              </button>
            </div>

            <div className="pt-2 border-t border-slate-800">
              <div className="text-[10px] font-mono uppercase text-slate-400 mb-1.5">
                Local CRDT OR-Set State ({allSelectedObs.length} records)
              </div>
              {allSelectedObs.length === 0 ? (
                <div className="text-xs font-mono text-slate-500 italic">
                  No observations stored on this node yet.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {allSelectedObs.map((obs) => (
                    <div
                      key={obs.uid}
                      className="p-2 rounded bg-slate-950/80 border border-slate-800 text-[11px] font-mono"
                    >
                      <div className="flex justify-between text-cyan-300">
                        <span>{obs.trackId}</span>
                        <span className="text-slate-500">{obs.uid}</span>
                      </div>
                      <div className="text-slate-200 mt-0.5">{obs.label}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {report && (
            <div className="panel-card rounded-xl p-4 border-emerald-500/40 bg-emerald-950/15 space-y-2 text-xs font-mono">
              <div className="flex items-center gap-2 text-emerald-300 font-bold">
                <CheckCircle2 className="w-4 h-4" />
                CRDT PARTITION HEAL CONVERGED
              </div>
              <div className="text-slate-300">
                Honest Nodes Synced: <strong>{report.totalHonestNodes}</strong>
              </div>
              <div className="text-slate-300">
                Verified Alerts Preserved:{" "}
                <strong className="text-emerald-300">
                  {report.uniqueVerifiedAlerts}
                </strong>
              </div>
              <div className="text-slate-300">
                Byzantine Quarantined:{" "}
                <strong className="text-rose-300">
                  {report.quarantinedNodes.length > 0
                    ? report.quarantinedNodes.join(", ")
                    : "None"}
                </strong>
              </div>
              <div className="text-slate-400">
                Global State Digest: <span className="text-cyan-300">0x{report.digestHex}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
