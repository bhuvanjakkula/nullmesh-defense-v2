/**
 * NULLMESH Consequential Divergence Time (CDT) Formal Verification Engine
 *
 * Exact mathematical parity with NULLMESH v0 (engine.py) plus extended practical
 * invariants for autonomous defense, medevac, and microgrid deconfliction.
 *
 * CDT measures how long multiple non-identical beliefs (possibility sets of exact
 * action labels) can coexist before their independently admissible fallback
 * decisions cease to guarantee coordination across every reachable joint world.
 */

export type Action = string;
export type AgentId = string;
export type InvariantId = string;

export interface IntentContract {
  agent: AgentId;
  role?: string;
  /** Map of tick -> sorted array of admissible action labels */
  schedule: Record<number, Action[]>;
}

export type JointWorld = Record<AgentId, Action>;

export interface InvariantSpec {
  id: InvariantId;
  name: string;
  description: string;
  holds: (world: JointWorld) => boolean;
}

export interface TickReport {
  t: number;
  worldCount: number;
  guaranteed: boolean;
  violatedInvariants: InvariantId[];
  firstViolatingWorld: JointWorld | null;
  sampleWorlds: JointWorld[];
}

export interface CDTResult {
  t0: number;
  tEnd: number;
  tStar: number | null;
  horizon: number | null;
  firstViolated: InvariantId[];
  causeWorld: JointWorld | null;
  ticks: TickReport[];
  explanation: string;
}

export interface DroppedAction {
  agent: AgentId;
  action: Action;
  t: number;
}

export interface RepairResult {
  description: string;
  cost: number;
  patchedContracts: IntentContract[];
  restoredHorizon: number | null;
  brokenInvariant: InvariantId | null;
  droppedActions: DroppedAction[];
  why: string;
}

export interface ScenarioPreset {
  id: string;
  title: string;
  domain: string;
  problemStatement: string;
  t0: number;
  tEnd: number;
  fallbackTime: number;
  hTarget: number;
  invariantIds: InvariantId[];
  contracts: IntentContract[];
}

/** Resolve admissible actions for an agent at integer tick t */
export function admissibleAt(contract: IntentContract, t: number): Action[] {
  const keys = Object.keys(contract.schedule)
    .map(Number)
    .filter((k) => k <= t);
  if (keys.length === 0) {
    throw new Error(`${contract.agent}: no contract coverage at t=${t}`);
  }
  const latest = Math.max(...keys);
  return Array.from(new Set(contract.schedule[latest])).sort();
}

/** Deterministic Cartesian product of admissible action sets */
export function reachableWorlds(
  contracts: IntentContract[],
  t: number,
  maxWorlds = 50000
): JointWorld[] {
  const sortedContracts = [...contracts].sort((a, b) =>
    a.agent.localeCompare(b.agent)
  );
  const agents = sortedContracts.map((c) => c.agent);
  const choiceSets = sortedContracts.map((c) => admissibleAt(c, t));

  const total = choiceSets.reduce((acc, s) => acc * s.length, 1);
  if (total > maxWorlds) {
    throw new Error(
      `State space (${total} worlds) exceeds interactive safety cap (${maxWorlds})`
    );
  }

  const worlds: JointWorld[] = [];
  const current: Action[] = new Array(agents.length);

  function dfs(idx: number) {
    if (idx === agents.length) {
      const world: JointWorld = {};
      for (let i = 0; i < agents.length; i++) {
        world[agents[i]] = current[i];
      }
      worlds.push(world);
      return;
    }
    for (const action of choiceSets[idx]) {
      current[idx] = action;
      dfs(idx + 1);
    }
  }

  dfs(0);
  return worlds;
}

/** Frozen v0 INV-003: Exclusive resource ownership (claim:R) */
export const INV_003: InvariantSpec = {
  id: "INV-003",
  name: "Exclusive Resource Ownership",
  description: "At most one agent may claim a given claim:<resource> in any reachable world.",
  holds: (world: JointWorld) => {
    const claimed = new Set<string>();
    for (const action of Object.values(world)) {
      if (!action.startsWith("claim:")) continue;
      const resource = action.slice("claim:".length);
      if (claimed.has(resource)) return false;
      claimed.add(resource);
    }
    return true;
  },
};

/** Frozen v0 INV-007: Reserve-once (reserve:R) */
export const INV_007: InvariantSpec = {
  id: "INV-007",
  name: "Reserve-Once Token",
  description: "At most one agent may spend a given reserve:<token> in any reachable world.",
  holds: (world: JointWorld) => {
    const spent = new Set<string>();
    for (const action of Object.values(world)) {
      if (!action.startsWith("reserve:")) continue;
      const token = action.slice("reserve:".length);
      if (spent.has(token)) return false;
      spent.add(token);
    }
    return true;
  },
};

/** Extended INV-011: Airspace / Zone Mutual Exclusion (enter:Z) */
export const INV_011: InvariantSpec = {
  id: "INV-011",
  name: "Corridor Mutual Exclusion",
  description: "At most one autonomous unit may enter a given narrow corridor enter:<zone>.",
  holds: (world: JointWorld) => {
    const occupied = new Set<string>();
    for (const action of Object.values(world)) {
      if (!action.startsWith("enter:")) continue;
      const zone = action.slice("enter:".length);
      if (occupied.has(zone)) return false;
      occupied.add(zone);
    }
    return true;
  },
};

/** Extended INV-014: Minimum Relay Quorum Continuity (relay:*) */
export const INV_014: InvariantSpec = {
  id: "INV-014",
  name: "Relay Quorum Continuity",
  description: "At least one node must maintain active relay:* coverage in every world.",
  holds: (world: JointWorld) => {
    return Object.values(world).some((a) => a.startsWith("relay:"));
  },
};

/** Extended INV-019: Aggregate Feeder / Power Load Ceiling (load:N <= 100) */
export const INV_019: InvariantSpec = {
  id: "INV-019",
  name: "Aggregate Load Ceiling (<=100MW)",
  description: "Sum of all load:<MW> draws across substations must not exceed 100 MW.",
  holds: (world: JointWorld) => {
    let total = 0;
    for (const action of Object.values(world)) {
      if (!action.startsWith("load:")) continue;
      const mw = Number(action.slice("load:".length));
      if (!Number.isNaN(mw)) total += mw;
    }
    return total <= 100;
  },
};

export const ALL_INVARIANTS: Record<InvariantId, InvariantSpec> = {
  "INV-003": INV_003,
  "INV-007": INV_007,
  "INV-011": INV_011,
  "INV-014": INV_014,
  "INV-019": INV_019,
};

export function evaluateInvariants(
  worlds: JointWorld[],
  invariants: InvariantSpec[]
): {
  guaranteed: boolean;
  violated: InvariantId[];
  firstViolatingWorld: JointWorld | null;
} {
  const violated: InvariantId[] = [];
  let firstViolatingWorld: JointWorld | null = null;

  for (const w of worlds) {
    for (const inv of invariants) {
      if (!inv.holds(w)) {
        if (!violated.includes(inv.id)) {
          violated.push(inv.id);
        }
        if (firstViolatingWorld === null) {
          firstViolatingWorld = w;
        }
      }
    }
  }

  return {
    guaranteed: violated.length === 0,
    violated,
    firstViolatingWorld,
  };
}

export function explainBreak(result: Omit<CDTResult, "explanation">): string {
  if (result.tStar === null || result.causeWorld === null) {
    return `Guaranteed coordination held across every evaluated tick from t=${result.t0} through t=${result.tEnd}. The coherence horizon remains open within this interval.`;
  }
  const witness = Object.entries(result.causeWorld)
    .map(([k, v]) => `${k}=${v}`)
    .join(", ");
  return `Guaranteed coordination broke at t*=${result.tStar} (Coherence Horizon H=${result.horizon}) violating ${result.firstViolated.join(", ")}. Deterministic counterexample witness: {${witness}}.`;
}

export function runCdt(
  contracts: IntentContract[],
  invariants: InvariantSpec[],
  t0: number,
  tEnd: number
): CDTResult {
  const ticks: TickReport[] = [];
  let tStar: number | null = null;
  let firstViolated: InvariantId[] = [];
  let causeWorld: JointWorld | null = null;

  for (let t = t0; t <= tEnd; t++) {
    const worlds = reachableWorlds(contracts, t);
    const { guaranteed, violated, firstViolatingWorld } = evaluateInvariants(
      worlds,
      invariants
    );
    ticks.push({
      t,
      worldCount: worlds.length,
      guaranteed,
      violatedInvariants: violated,
      firstViolatingWorld,
      sampleWorlds: worlds.slice(0, 8),
    });

    if (tStar === null && !guaranteed) {
      tStar = t;
      firstViolated = violated;
      causeWorld = firstViolatingWorld;
    }
  }

  const horizon = tStar === null ? null : tStar - t0;
  const base = {
    t0,
    tEnd,
    tStar,
    horizon,
    firstViolated,
    causeWorld,
    ticks,
  };

  return {
    ...base,
    explanation: explainBreak(base),
  };
}

function subsetsNonEmpty(actions: Action[]): Action[][] {
  const sorted = [...actions].sort();
  const res: Action[][] = [];
  const total = 1 << sorted.length;
  for (let mask = 1; mask < total; mask++) {
    const subset: Action[] = [];
    for (let i = 0; i < sorted.length; i++) {
      if (mask & (1 << i)) subset.push(sorted[i]);
    }
    res.push(subset);
  }
  return res;
}

/**
 * Exact deletion-only minimal-cost repair search (parity with NULLMESH v0 engine.py).
 * Deletes the minimum number of admissible fallback actions at fallbackTime while
 * keeping every agent's action set non-empty so that H >= hTarget (or stays open).
 */
export function repairCostSearch(
  contracts: IntentContract[],
  invariants: InvariantSpec[],
  t0: number,
  tEnd: number,
  hTarget: number,
  fallbackTime: number
): RepairResult | null {
  const byAgent = new Map(contracts.map((c) => [c.agent, c]));
  const mutable = contracts.filter((c) => fallbackTime in c.schedule);
  if (mutable.length === 0) return null;

  const optionLists = mutable.map((c) => {
    const extras = Array.from(new Set(c.schedule[fallbackTime])).sort();
    return subsetsNonEmpty(extras).map((keep) => ({
      agent: c.agent,
      keep,
      droppedCount: extras.length - keep.length,
    }));
  });

  const candidates: Array<{
    description: string;
    cost: number;
    patched: Map<AgentId, IntentContract>;
    restoredHorizon: number | null;
  }> = [];

  const chosen: Array<{ agent: AgentId; keep: Action[]; droppedCount: number }> =
    new Array(optionLists.length);

  function search(idx: number) {
    if (idx === optionLists.length) {
      const cost = chosen.reduce((acc, item) => acc + item.droppedCount, 0);
      if (cost === 0) return;

      const patched = new Map(byAgent);
      const bits: string[] = [];
      for (const item of chosen) {
        const orig = byAgent.get(item.agent)!;
        patched.set(item.agent, {
          ...orig,
          schedule: {
            ...orig.schedule,
            [fallbackTime]: item.keep,
          },
        });
        bits.push(`${item.agent}->keep [${item.keep.join(", ")}]`);
      }

      const res = runCdt(Array.from(patched.values()), invariants, t0, tEnd);
      const restored = res.tStar === null ? tEnd - t0 + 1 : res.horizon;
      if (
        res.tStar === null ||
        (res.horizon !== null && res.horizon >= hTarget)
      ) {
        candidates.push({
          description: `amend ${bits.join("; ")}`,
          cost,
          patched,
          restoredHorizon: restored,
        });
      }
      return;
    }

    for (const opt of optionLists[idx]) {
      chosen[idx] = opt;
      search(idx + 1);
    }
  }

  search(0);
  if (candidates.length === 0) return null;

  candidates.sort((a, b) =>
    a.cost !== b.cost
      ? a.cost - b.cost
      : a.description.localeCompare(b.description)
  );
  const best = candidates[0];
  const original = runCdt(contracts, invariants, t0, tEnd);

  const droppedActions: DroppedAction[] = [];
  for (const c of [...mutable].sort((a, b) => a.agent.localeCompare(b.agent))) {
    const origSet = new Set(c.schedule[fallbackTime]);
    const keptSet = new Set(best.patched.get(c.agent)!.schedule[fallbackTime]);
    for (const action of Array.from(origSet).sort()) {
      if (!keptSet.has(action)) {
        droppedActions.push({ agent: c.agent, action, t: fallbackTime });
      }
    }
  }

  return {
    description: best.description,
    cost: best.cost,
    patchedContracts: Array.from(best.patched.values()),
    restoredHorizon: best.restoredHorizon,
    brokenInvariant: original.firstViolated[0] ?? null,
    droppedActions,
    why: "product of admissible fallbacks contained a violating tuple",
  };
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: "killer-demo",
    title: "v0 Canonical: Exclusive Resource Collision",
    domain: "NULLMESH v0 Reference",
    problemStatement:
      "Agents A & B hold disjoint primary claims (alpha/bravo). At t=12 without comms, both expand to fallback {alpha, bravo}, creating 4 reachable worlds and breaking INV-003.",
    t0: 0,
    tEnd: 20,
    fallbackTime: 12,
    hTarget: 20,
    invariantIds: ["INV-003"],
    contracts: [
      {
        agent: "A",
        role: "Autonomous Node Alpha",
        schedule: { 0: ["claim:alpha"], 12: ["claim:alpha", "claim:bravo"] },
      },
      {
        agent: "B",
        role: "Autonomous Node Bravo",
        schedule: { 0: ["claim:bravo"], 12: ["claim:bravo", "claim:alpha"] },
      },
      {
        agent: "C",
        role: "Observer Relay",
        schedule: { 0: ["idle"] },
      },
    ],
  },
  {
    id: "reserve-collision",
    title: "v0 Reserve-Once: Fuel Double-Spend",
    domain: "Autonomous Logistics",
    problemStatement:
      "Under comms blackout, two field units fall back to drawing from the same emergency fuel reserve at t=8, violating INV-007 (reserve-once) while INV-003 holds.",
    t0: 0,
    tEnd: 16,
    fallbackTime: 8,
    hTarget: 16,
    invariantIds: ["INV-003", "INV-007"],
    contracts: [
      {
        agent: "A",
        role: "Forward Unit A",
        schedule: { 0: ["claim:north"], 8: ["claim:north", "reserve:fuel"] },
      },
      {
        agent: "B",
        role: "Forward Unit B",
        schedule: { 0: ["claim:south"], 8: ["claim:south", "reserve:fuel"] },
      },
      {
        agent: "C",
        role: "Depot Monitor",
        schedule: { 0: ["idle"] },
      },
    ],
  },
  {
    id: "medevac-uav-blackout",
    title: "Medevac UAV Corridor Deconfliction",
    domain: "Disaster Response / Airspace",
    problemStatement:
      "Four autonomous medical-evacuation UAVs lose SATCOM over a storm-damaged valley. At t=10, local fallback plans allow two UAVs to enter the same narrow canyon corridor and drop relay coverage.",
    t0: 0,
    tEnd: 20,
    fallbackTime: 10,
    hTarget: 20,
    invariantIds: ["INV-011", "INV-014", "INV-007"],
    contracts: [
      {
        agent: "UAV-1",
        role: "Trauma Lift",
        schedule: {
          0: ["enter:canyon-east"],
          10: ["enter:canyon-east", "enter:canyon-west"],
        },
      },
      {
        agent: "UAV-2",
        role: "Blood Supply",
        schedule: {
          0: ["enter:canyon-west"],
          10: ["enter:canyon-west", "enter:canyon-east"],
        },
      },
      {
        agent: "UAV-3",
        role: "Comms Loiter",
        schedule: {
          0: ["relay:ridge-high"],
          10: ["relay:ridge-high", "reserve:helipad-pad1"],
        },
      },
      {
        agent: "UAV-4",
        role: "Triage Scout",
        schedule: {
          0: ["enter:valley-north"],
          10: ["enter:valley-north", "reserve:helipad-pad1"],
        },
      },
    ],
  },
  {
    id: "microgrid-blackstart",
    title: "Microgrid Black-Start Load Shedding",
    domain: "Critical Infrastructure",
    problemStatement:
      "After a fiber cut isolates regional substations, autonomous black-start controllers expand draw at t=6. Combined fallback loads can exceed the 100 MW tie-line ceiling (INV-019), risking cascade blackout.",
    t0: 0,
    tEnd: 15,
    fallbackTime: 6,
    hTarget: 15,
    invariantIds: ["INV-019", "INV-014"],
    contracts: [
      {
        agent: "SUB-NORTH",
        role: "Hospital Feeder",
        schedule: { 0: ["load:35"], 6: ["load:35", "load:55"] },
      },
      {
        agent: "SUB-EAST",
        role: "Water Treatment",
        schedule: { 0: ["load:30"], 6: ["load:30", "load:50"] },
      },
      {
        agent: "SUB-WEST",
        role: "Industrial Grid",
        schedule: { 0: ["load:25"], 6: ["load:25", "load:40"] },
      },
      {
        agent: "CTRL-RELAY",
        role: "SCADA Mesh Relay",
        schedule: { 0: ["relay:hf-scada"], 6: ["relay:hf-scada"] },
      },
    ],
  },
];
