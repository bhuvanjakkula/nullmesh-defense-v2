/**
 * NullMesh Defense v2 — Multi-Domain Adaptive Transport & STANAG 5066 Fallback Router
 *
 * Solves real-world multi-domain outage routing across:
 * 1. Optical Intersatellite Links (ISL) — 10 Gbps, 12ms RTT, weather/QBER sensitive
 * 2. Tactical RF Mesh — 25 Mbps, 35ms RTT, EW jamming sensitive
 * 3. HF / STANAG 5066 NVIS Fallback — 4.8 kbps, 450ms RTT, blackout-resilient
 *
 * Includes Dijkstra multi-metric routing, DTN store-and-forward custody queueing,
 * Reed-Solomon (n,k) erasure coding overhead calculation, and adaptive semantic
 * compression when links degrade to HF fallback.
 */

import type { BundlePriority } from "./pqc-dtn";

export type TransportDomain = "OPTICAL_ISL" | "TACTICAL_RF" | "HF_STANAG_5066";
export type LinkStatus = "ONLINE" | "DEGRADED" | "JAMMED" | "QBER_ABORTED" | "SEVERED";

export interface MeshNode {
  id: string;
  label: string;
  tier: "SPACE" | "AIR_EDGE" | "COMMAND" | "GROUND_HF";
  x: number; // SVG 0..900
  y: number; // SVG 0..420
  online: boolean;
  queuedBundles: number;
}

export interface MeshLink {
  id: string;
  from: string;
  to: string;
  domain: TransportDomain;
  bandwidthKbps: number;
  latencyMs: number;
  packetLossPercent: number;
  qberPercent: number;
  status: LinkStatus;
}

export interface RoutePlan {
  reachable: boolean;
  pathNodes: string[];
  pathLinks: MeshLink[];
  bottleneckDomain: TransportDomain | "STORE_AND_FORWARD_QUEUE";
  bottleneckKbps: number;
  totalLatencyMs: number;
  originalBytes: number;
  effectiveBytes: number;
  compressionMode: "NONE_RAW" | "ZSTD_TELEMETRY" | "HF_SEMANTIC_DELTA_94PCT";
  fragmentCount: number;
  mtuBytes: number;
  reedSolomonScheme: string;
  estimatedTxSeconds: number;
  custodyMode: "IMMEDIATE_DELIVERY" | "DTN_STORE_AND_FORWARD_CUSTODY";
  summary: string;
}

export function createDefaultTopology(): { nodes: MeshNode[]; links: MeshLink[] } {
  const nodes: MeshNode[] = [
    { id: "CMD-HQ", label: "Command Core", tier: "COMMAND", x: 95, y: 215, online: true, queuedBundles: 0 },
    { id: "LEO-SAT-1", label: "LEO Optical-1", tier: "SPACE", x: 315, y: 72, online: true, queuedBundles: 0 },
    { id: "LEO-SAT-2", label: "LEO Optical-2", tier: "SPACE", x: 585, y: 72, online: true, queuedBundles: 0 },
    { id: "AIR-RELAY-A", label: "HALE UAV Relay", tier: "AIR_EDGE", x: 325, y: 215, online: true, queuedBundles: 0 },
    { id: "AIR-RELAY-B", label: "Tactical Mesh-B", tier: "AIR_EDGE", x: 575, y: 215, online: true, queuedBundles: 0 },
    { id: "HF-NVIS-1", label: "HF STANAG-5066", tier: "GROUND_HF", x: 450, y: 350, online: true, queuedBundles: 0 },
    { id: "EDGE-FWD", label: "Forward Edge", tier: "AIR_EDGE", x: 805, y: 215, online: true, queuedBundles: 0 },
  ];

  const links: MeshLink[] = [
    {
      id: "L-OPT-1",
      from: "CMD-HQ",
      to: "LEO-SAT-1",
      domain: "OPTICAL_ISL",
      bandwidthKbps: 10_000_000,
      latencyMs: 14,
      packetLossPercent: 0.01,
      qberPercent: 1.8,
      status: "ONLINE",
    },
    {
      id: "L-OPT-2",
      from: "LEO-SAT-1",
      to: "LEO-SAT-2",
      domain: "OPTICAL_ISL",
      bandwidthKbps: 10_000_000,
      latencyMs: 12,
      packetLossPercent: 0.01,
      qberPercent: 2.1,
      status: "ONLINE",
    },
    {
      id: "L-OPT-3",
      from: "LEO-SAT-2",
      to: "EDGE-FWD",
      domain: "OPTICAL_ISL",
      bandwidthKbps: 10_000_000,
      latencyMs: 14,
      packetLossPercent: 0.02,
      qberPercent: 2.0,
      status: "ONLINE",
    },
    {
      id: "L-RF-1",
      from: "CMD-HQ",
      to: "AIR-RELAY-A",
      domain: "TACTICAL_RF",
      bandwidthKbps: 25_000,
      latencyMs: 32,
      packetLossPercent: 0.4,
      qberPercent: 0,
      status: "ONLINE",
    },
    {
      id: "L-RF-2",
      from: "AIR-RELAY-A",
      to: "AIR-RELAY-B",
      domain: "TACTICAL_RF",
      bandwidthKbps: 25_000,
      latencyMs: 38,
      packetLossPercent: 0.6,
      qberPercent: 0,
      status: "ONLINE",
    },
    {
      id: "L-RF-3",
      from: "AIR-RELAY-B",
      to: "EDGE-FWD",
      domain: "TACTICAL_RF",
      bandwidthKbps: 25_000,
      latencyMs: 30,
      packetLossPercent: 0.5,
      qberPercent: 0,
      status: "ONLINE",
    },
    {
      id: "L-CROSS-1",
      from: "LEO-SAT-1",
      to: "AIR-RELAY-A",
      domain: "TACTICAL_RF",
      bandwidthKbps: 18_000,
      latencyMs: 42,
      packetLossPercent: 0.8,
      qberPercent: 0,
      status: "ONLINE",
    },
    {
      id: "L-CROSS-2",
      from: "LEO-SAT-2",
      to: "AIR-RELAY-B",
      domain: "TACTICAL_RF",
      bandwidthKbps: 18_000,
      latencyMs: 42,
      packetLossPercent: 0.8,
      qberPercent: 0,
      status: "ONLINE",
    },
    {
      id: "L-HF-1",
      from: "CMD-HQ",
      to: "HF-NVIS-1",
      domain: "HF_STANAG_5066",
      bandwidthKbps: 4.8,
      latencyMs: 420,
      packetLossPercent: 2.5,
      qberPercent: 0,
      status: "ONLINE",
    },
    {
      id: "L-HF-2",
      from: "HF-NVIS-1",
      to: "EDGE-FWD",
      domain: "HF_STANAG_5066",
      bandwidthKbps: 4.8,
      latencyMs: 460,
      packetLossPercent: 2.8,
      qberPercent: 0,
      status: "ONLINE",
    },
  ];

  return { nodes, links };
}

function linkCost(link: MeshLink, priority: BundlePriority): number {
  if (
    link.status === "SEVERED" ||
    link.status === "JAMMED" ||
    link.status === "QBER_ABORTED"
  ) {
    return Infinity;
  }
  const degradePenalty = link.status === "DEGRADED" ? 3.5 : 1;
  const domainWeight =
    link.domain === "OPTICAL_ISL"
      ? 1
      : link.domain === "TACTICAL_RF"
        ? 4
        : priority === "FLASH"
          ? 28
          : 60;
  return (
    (link.latencyMs + 1000 / Math.max(link.bandwidthKbps, 1)) *
    domainWeight *
    degradePenalty
  );
}

/**
 * Multi-metric Dijkstra router with DTN fragmentation & Reed-Solomon FEC planning.
 */
export function computeAdaptiveRoute(params: {
  nodes: MeshNode[];
  links: MeshLink[];
  sourceId: string;
  destId: string;
  payloadBytes: number;
  priority: BundlePriority;
}): RoutePlan {
  const { nodes, links, sourceId, destId, payloadBytes, priority } = params;
  const onlineSet = new Set(nodes.filter((n) => n.online).map((n) => n.id));

  const dist = new Map<string, number>();
  const prevNode = new Map<string, string>();
  const prevLink = new Map<string, MeshLink>();
  const visited = new Set<string>();

  for (const n of nodes) dist.set(n.id, Infinity);
  if (onlineSet.has(sourceId)) dist.set(sourceId, 0);

  while (true) {
    let u: string | null = null;
    let best = Infinity;
    for (const [id, d] of dist.entries()) {
      if (!visited.has(id) && d < best) {
        best = d;
        u = id;
      }
    }
    if (u === null || u === destId) break;
    visited.add(u);

    for (const link of links) {
      let v: string | null = null;
      if (link.from === u) v = link.to;
      else if (link.to === u) v = link.from;
      if (!v || visited.has(v) || !onlineSet.has(v)) continue;

      const c = linkCost(link, priority);
      if (!Number.isFinite(c)) continue;
      const alt = best + c;
      if (alt < (dist.get(v) ?? Infinity)) {
        dist.set(v, alt);
        prevNode.set(v, u);
        prevLink.set(v, link);
      }
    }
  }

  if (!onlineSet.has(destId) || !Number.isFinite(dist.get(destId) ?? Infinity)) {
    return {
      reachable: false,
      pathNodes: [sourceId],
      pathLinks: [],
      bottleneckDomain: "STORE_AND_FORWARD_QUEUE",
      bottleneckKbps: 0,
      totalLatencyMs: 0,
      originalBytes: payloadBytes,
      effectiveBytes: payloadBytes,
      compressionMode: "NONE_RAW",
      fragmentCount: Math.ceil(payloadBytes / 1200),
      mtuBytes: 1200,
      reedSolomonScheme: "RS(16,12) — 25% erasure tolerance",
      estimatedTxSeconds: Infinity,
      custodyMode: "DTN_STORE_AND_FORWARD_CUSTODY",
      summary:
        "All physical paths severed or jammed. Bundle sealed in persistent SQLite DTN Custody Vault at source node for automatic store-and-forward delivery upon partition heal.",
    };
  }

  // Reconstruct path
  const pathNodes: string[] = [];
  const pathLinks: MeshLink[] = [];
  let cur: string | undefined = destId;
  while (cur) {
    pathNodes.unshift(cur);
    const l = prevLink.get(cur);
    if (l) pathLinks.unshift(l);
    cur = prevNode.get(cur);
  }

  const bottleneckLink = pathLinks.reduce((min, l) =>
    l.bandwidthKbps < min.bandwidthKbps ? l : min
  );
  const bottleneckDomain = bottleneckLink.domain;
  const bottleneckKbps =
    bottleneckLink.status === "DEGRADED"
      ? bottleneckLink.bandwidthKbps * 0.4
      : bottleneckLink.bandwidthKbps;
  const totalLatencyMs = pathLinks.reduce((acc, l) => acc + l.latencyMs, 0);

  // Adaptive semantic compression & MTU + Reed-Solomon FEC selection by domain
  let compressionMode: RoutePlan["compressionMode"] = "NONE_RAW";
  let effectiveBytes = payloadBytes;
  let mtuBytes = 9000;
  let rsRatio = 1.1;
  let reedSolomonScheme = "RS(22,20) — 9% optical FEC";

  if (bottleneckDomain === "TACTICAL_RF") {
    compressionMode = "ZSTD_TELEMETRY";
    effectiveBytes = Math.max(256, Math.round(payloadBytes * 0.45));
    mtuBytes = 1200;
    rsRatio = 1.25;
    reedSolomonScheme = "RS(16,12) — 25% anti-jamming erasure tolerance";
  } else if (bottleneckDomain === "HF_STANAG_5066") {
    compressionMode = "HF_SEMANTIC_DELTA_94PCT";
    effectiveBytes = Math.max(128, Math.round(payloadBytes * 0.06));
    mtuBytes = 256;
    rsRatio = 1.5;
    reedSolomonScheme = "RS(12,8) ARQ + STANAG 5066 — 33% ionospheric fade recovery";
  }

  const codedBytes = Math.ceil(effectiveBytes * rsRatio);
  const fragmentCount = Math.max(1, Math.ceil(codedBytes / mtuBytes));
  const txSeconds = Number(
    ((codedBytes * 8) / (bottleneckKbps * 1000) + totalLatencyMs / 1000).toFixed(3)
  );

  const summary =
    bottleneckDomain === "OPTICAL_ISL"
      ? `Primary Optical ISL path active (${pathNodes.join(" → ")}). Full-fidelity payload with QKD+ML-KEM-768 encryption.`
      : bottleneckDomain === "TACTICAL_RF"
        ? `Optical path unavailable — rerouted via Tactical RF Mesh (${pathNodes.join(" → ")}). Applied ZSTD telemetry compression and RS(16,12) anti-jamming FEC.`
        : `Optical & RF denied — survived via HF/STANAG 5066 NVIS fallback (${pathNodes.join(" → ")}). Engaged 94% semantic delta compression so mission-critical ${priority} intent still arrives.`;

  return {
    reachable: true,
    pathNodes,
    pathLinks,
    bottleneckDomain,
    bottleneckKbps: Number(bottleneckKbps.toFixed(1)),
    totalLatencyMs,
    originalBytes: payloadBytes,
    effectiveBytes: codedBytes,
    compressionMode,
    fragmentCount,
    mtuBytes,
    reedSolomonScheme,
    estimatedTxSeconds: txSeconds,
    custodyMode: "IMMEDIATE_DELIVERY",
    summary,
  };
}
