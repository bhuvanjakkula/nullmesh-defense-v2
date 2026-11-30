/**
 * NullMesh Defense v2 — BB84 Quantum Key Distribution (QKD) & QBER Eavesdropper Lab
 *
 * Implements photon-by-photon BB84 quantum key exchange with:
 * - Rectilinear (+) and Diagonal (x) basis selection
 * - Configurable Eve intercept-resend eavesdropping probability (0% - 100%)
 * - Channel depolarization noise
 * - Sifted key extraction, Quantum Bit Error Rate (QBER) measurement
 * - Shor-Preskill 11% theoretical security threshold & automated failover to
 *   ML-KEM-768 PQC-ratcheted Tactical RF / HF transport
 */

export type Basis = "+" | "x";
export type Bit = 0 | 1;

export interface PhotonEvent {
  index: number;
  aliceBit: Bit;
  aliceBasis: Basis;
  eveIntercepted: boolean;
  eveBasis: Basis | null;
  bobBasis: Basis;
  bobBit: Bit;
  basesMatch: boolean;
  bitError: boolean;
}

export type SecurityPosture =
  | "QKD_SECURE"
  | "QKD_ELEVATED_NOISE"
  | "COMPROMISED_FAILOVER_PQC";

export interface BB84SimulationResult {
  totalPhotons: number;
  siftedLength: number;
  errorCount: number;
  qberPercent: number;
  shorPreskillThresholdPercent: number;
  eveInterceptRatePercent: number;
  channelNoisePercent: number;
  posture: SecurityPosture;
  activeTransport: "OPTICAL_QKD_HYBRID" | "ML_KEM_768_TACTICAL_RF";
  siftedKeyHex: string;
  amplifiedKeyHex: string | null;
  keyRateEfficiencyPercent: number;
  sampleEvents: PhotonEvent[];
  recommendation: string;
}

/** Deterministic PRNG (Mulberry32) so runs can be reproduced or re-seeded */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bitsToHex(bits: Bit[]): string {
  let hex = "";
  for (let i = 0; i + 3 < bits.length; i += 4) {
    const nibble =
      (bits[i] << 3) | (bits[i + 1] << 2) | (bits[i + 2] << 1) | bits[i + 3];
    hex += nibble.toString(16);
  }
  return hex || "0";
}

/** Lightweight privacy amplification hash (256-bit folding for deterministic display) */
function privacyAmplifyBits(bits: Bit[], qberRatio: number): string | null {
  // Shor-Preskill bound: secure key rate r = 1 - 2*h2(QBER); drops to 0 at QBER >= 11%
  if (qberRatio >= 0.11 || bits.length < 16) return null;
  const h2 =
    qberRatio <= 0
      ? 0
      : -qberRatio * Math.log2(qberRatio) -
        (1 - qberRatio) * Math.log2(1 - qberRatio);
  const netRatio = Math.max(0, 1 - 2 * h2);
  const outBits = Math.max(16, Math.floor(bits.length * netRatio));

  // Full-rank Toeplitz universal hash matrix for privacy amplification
  const m = Math.min(outBits, 256);
  const n = bits.length;
  const toeplitzRng = mulberry32(0x9e3779b9 ^ (n * 2654435761));
  const toeplitzVec: Bit[] = new Array(m + n);
  for (let k = 0; k < m + n; k++) {
    toeplitzVec[k] = toeplitzRng() < 0.5 ? 0 : 1;
  }

  const out: Bit[] = [];
  for (let i = 0; i < m; i++) {
    let acc = 0;
    for (let j = 0; j < n; j++) {
      if (toeplitzVec[i + j] === 1) {
        acc ^= bits[j];
      }
    }
    out.push((acc & 1) as Bit);
  }
  return bitsToHex(out);
}

export function runBB84Simulation(params: {
  photonCount: number;
  eveInterceptRate: number; // 0 to 1
  channelNoise: number; // 0 to 0.25
  seed?: number;
}): BB84SimulationResult {
  const rng = mulberry32(params.seed ?? Date.now());
  const shorPreskillThresholdPercent = 11.0;

  const events: PhotonEvent[] = [];
  const siftedAlice: Bit[] = [];
  let errorCount = 0;

  for (let i = 0; i < params.photonCount; i++) {
    const aliceBit: Bit = rng() < 0.5 ? 0 : 1;
    const aliceBasis: Basis = rng() < 0.5 ? "+" : "x";

    let transmittedBit: Bit = aliceBit;
    let transmittedBasis: Basis = aliceBasis;
    let eveIntercepted = false;
    let eveBasis: Basis | null = null;

    // Eve intercept-resend attack
    if (rng() < params.eveInterceptRate) {
      eveIntercepted = true;
      eveBasis = rng() < 0.5 ? "+" : "x";
      if (eveBasis !== aliceBasis) {
        // Measuring in wrong basis collapses state randomly
        transmittedBit = rng() < 0.5 ? 0 : 1;
      }
      transmittedBasis = eveBasis;
    }

    // Channel depolarization noise
    if (rng() < params.channelNoise) {
      transmittedBit = (transmittedBit ^ 1) as Bit;
    }

    // Bob chooses measurement basis
    const bobBasis: Basis = rng() < 0.5 ? "+" : "x";
    let bobBit: Bit;
    if (bobBasis === transmittedBasis) {
      bobBit = transmittedBit;
    } else {
      bobBit = rng() < 0.5 ? 0 : 1;
    }

    const basesMatch = aliceBasis === bobBasis;
    const bitError = basesMatch && aliceBit !== bobBit;

    if (basesMatch) {
      siftedAlice.push(aliceBit);
      if (bitError) errorCount++;
    }

    if (i < 48) {
      events.push({
        index: i + 1,
        aliceBit,
        aliceBasis,
        eveIntercepted,
        eveBasis,
        bobBasis,
        bobBit,
        basesMatch,
        bitError,
      });
    }
  }

  const siftedLength = siftedAlice.length;
  const qberRatio = siftedLength > 0 ? errorCount / siftedLength : 0;
  const qberPercent = Number((qberRatio * 100).toFixed(2));

  let posture: SecurityPosture = "QKD_SECURE";
  let activeTransport: "OPTICAL_QKD_HYBRID" | "ML_KEM_768_TACTICAL_RF" =
    "OPTICAL_QKD_HYBRID";
  let recommendation =
    "Optical QKD channel healthy. Combining privacy-amplified quantum key with ML-KEM-768 hybrid ratchet.";

  if (qberPercent >= shorPreskillThresholdPercent) {
    posture = "COMPROMISED_FAILOVER_PQC";
    activeTransport = "ML_KEM_768_TACTICAL_RF";
    recommendation =
      "CRITICAL: QBER breached 11.0% Shor-Preskill bound (active eavesdropper or severe optical attack). QKD key aborted; traffic automatically failed over to ML-KEM-768 PQC-ratcheted Tactical RF mesh.";
  } else if (qberPercent >= 5.0) {
    posture = "QKD_ELEVATED_NOISE";
    activeTransport = "OPTICAL_QKD_HYBRID";
    recommendation =
      "WARNING: Elevated QBER detected (5%–11%). Tightening privacy amplification compression ratio and pre-warming ML-KEM-768 RF failover session.";
  }

  const amplifiedKeyHex = privacyAmplifyBits(siftedAlice, qberRatio);
  const keyRateEfficiencyPercent =
    amplifiedKeyHex && params.photonCount > 0
      ? Number((((amplifiedKeyHex.length * 4) / params.photonCount) * 100).toFixed(1))
      : 0;

  return {
    totalPhotons: params.photonCount,
    siftedLength,
    errorCount,
    qberPercent,
    shorPreskillThresholdPercent,
    eveInterceptRatePercent: Number((params.eveInterceptRate * 100).toFixed(1)),
    channelNoisePercent: Number((params.channelNoise * 100).toFixed(1)),
    posture,
    activeTransport,
    siftedKeyHex: bitsToHex(siftedAlice.slice(0, 128)),
    amplifiedKeyHex,
    keyRateEfficiencyPercent,
    sampleEvents: events,
    recommendation,
  };
}
