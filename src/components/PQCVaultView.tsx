"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  FileWarning,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import {
  sealMeshBundle,
  tamperCiphertext,
  verifyAndOpenBundle,
  type BundlePriority,
  type SealedMeshBundle,
  type VerificationReport,
} from "@/lib/pqc-dtn";

export default function PQCVaultView() {
  const [sourceNode, setSourceNode] = useState("CMD-HQ");
  const [destinationNode, setDestinationNode] = useState("EDGE-FWD");
  const [priority, setPriority] = useState<BundlePriority>("FLASH");
  const [payload, setPayload] = useState(
    "MEDEVAC UAV-1 AUTHORIZED FOR CANYON-EAST CORRIDOR. FALLBACK RESERVE FUEL ALLOCATED TO UNIT-A ONLY."
  );

  const [bundle, setBundle] = useState<SealedMeshBundle | null>(null);
  const [verification, setVerification] = useState<VerificationReport | null>(
    null
  );
  const [tampered, setTampered] = useState(false);
  const [busy, setBusy] = useState(false);
  const [vaultHistory, setVaultHistory] = useState<SealedMeshBundle[]>([]);

  const handleSeal = async () => {
    setBusy(true);
    try {
      const sealed = await sealMeshBundle({
        sourceNode,
        destinationNode,
        priority,
        payload,
      });
      setBundle(sealed);
      setTampered(false);
      setVerification(null);
      setVaultHistory((prev) => [sealed, ...prev].slice(0, 6));
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (target: SealedMeshBundle) => {
    setBusy(true);
    try {
      const report = await verifyAndOpenBundle(target);
      setVerification(report);
    } finally {
      setBusy(false);
    }
  };

  const handleTamper = async () => {
    if (!bundle) return;
    const corrupted = tamperCiphertext(bundle);
    setBundle(corrupted);
    setTampered(true);
    const report = await verifyAndOpenBundle(corrupted);
    setVerification(report);
  };

  return (
    <div className="space-y-5">
      <div className="panel-card rounded-xl p-5">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-400">
          <Lock className="w-4 h-4" />
          NIST FIPS 203 ML-KEM-768 + FIPS 204 ML-DSA-65 + Real WebCrypto AES-256-GCM
        </div>
        <h2 className="text-xl font-semibold text-white mt-1">
          Hybrid Post-Quantum DTN Encrypted Bundle Vault
        </h2>
        <p className="text-sm text-slate-400 mt-1 max-w-3xl">
          Upgrades NullMesh v0.1&apos;s unencrypted Ed25519 store-and-forward objects
          with real browser-native AES-256-GCM authenticated encryption, HKDF-SHA-256
          hybrid session derivation, ECDSA-P256 + ML-DSA-65 dual-signature binding,
          and live 1-bit tamper rejection.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Left: Composer */}
        <div className="panel-card rounded-xl p-5 space-y-4">
          <div className="text-xs font-mono uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <KeyRound className="w-4 h-4" />
            1. Compose &amp; Seal Quantum-Safe DTN Bundle
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-mono text-slate-400 block mb-1">
                SOURCE NODE
              </label>
              <input
                value={sourceNode}
                onChange={(e) => setSourceNode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:border-cyan-400 outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-slate-400 block mb-1">
                DESTINATION
              </label>
              <input
                value={destinationNode}
                onChange={(e) => setDestinationNode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:border-cyan-400 outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-slate-400 block mb-1">
                PRIORITY
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as BundlePriority)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-white focus:border-cyan-400 outline-none"
              >
                <option value="FLASH">FLASH</option>
                <option value="PRIORITY">PRIORITY</option>
                <option value="ROUTINE">ROUTINE</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-mono text-slate-400 block mb-1">
              MISSION PAYLOAD (PLAINTEXT TO ENCRYPT)
            </label>
            <textarea
              rows={4}
              value={payload}
              onChange={(e) => setPayload(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-100 focus:border-cyan-400 outline-none resize-none"
            />
          </div>

          <button
            onClick={handleSeal}
            disabled={busy || !payload.trim()}
            className="w-full py-2.5 rounded-lg text-xs font-mono font-semibold bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 hover:bg-cyan-500/30 disabled:opacity-40 transition cursor-pointer flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            Seal Bundle with ML-KEM-768 + AES-256-GCM + ML-DSA-65
          </button>

          {/* Custody Store History */}
          {vaultHistory.length > 0 && (
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="text-[11px] font-mono uppercase text-slate-400">
                Local DTN Store-and-Forward Custody Vault ({vaultHistory.length} sealed)
              </div>
              <div className="space-y-1.5">
                {vaultHistory.map((item) => (
                  <button
                    key={item.bundleId}
                    onClick={() => {
                      setBundle(item);
                      setTampered(false);
                      setVerification(null);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg bg-slate-950/70 border border-slate-800 hover:border-cyan-500/40 transition cursor-pointer flex items-center justify-between text-xs font-mono"
                  >
                    <span className="text-cyan-300">{item.bundleId}</span>
                    <span className="text-slate-400">
                      {item.sourceNode} → {item.destinationNode}
                    </span>
                    <span className="text-emerald-400">{item.sizeBytes} B</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Cryptographic Inspector & Tamper Lab */}
        <div className="panel-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              2. Envelope Inspector &amp; Adversary Tamper Test
            </span>
            {bundle && (
              <span className="text-[11px] font-mono text-slate-400">
                {bundle.bundleId} · {bundle.sizeBytes} B wire
              </span>
            )}
          </div>

          {!bundle ? (
            <div className="h-64 flex flex-col items-center justify-center text-center border border-dashed border-slate-800 rounded-lg p-6 text-slate-500 text-xs font-mono">
              <Lock className="w-8 h-8 mb-2 opacity-40" />
              Click &quot;Seal Bundle&quot; to generate real AES-256-GCM ciphertext,
              ECDSA-P256 signature, and FIPS 203/204 PQC envelope metadata.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5 text-[11px] font-mono">
                <div className="bg-slate-950/70 p-2.5 rounded border border-slate-800">
                  <div className="text-slate-500">KEM SUITE</div>
                  <div className="text-cyan-300 mt-0.5">{bundle.pqc.kemAlgorithm}</div>
                </div>
                <div className="bg-slate-950/70 p-2.5 rounded border border-slate-800">
                  <div className="text-slate-500">SIGNATURE SUITE</div>
                  <div className="text-violet-300 mt-0.5">ML-DSA-65 + ECDSA</div>
                </div>
                <div className="bg-slate-950/70 p-2.5 rounded border border-slate-800">
                  <div className="text-slate-500">FIPS 203 CT / PK</div>
                  <div className="text-slate-200 mt-0.5">
                    {bundle.pqc.mlKemCiphertextBytes}B / {bundle.pqc.mlKemPublicKeyBytes}B
                  </div>
                </div>
                <div className="bg-slate-950/70 p-2.5 rounded border border-slate-800">
                  <div className="text-slate-500">FIPS 204 SIG SIZE</div>
                  <div className="text-slate-200 mt-0.5">
                    {bundle.pqc.mlDsaSignatureBytes}B
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-[11px] font-mono">
                <div>
                  <span className="text-slate-500 block">
                    AES-256-GCM CIPHERTEXT (HEX) {tampered && "— TAMPERED!"}
                  </span>
                  <div
                    className={`p-2 rounded bg-slate-950 border break-all max-h-20 overflow-y-auto ${
                      tampered
                        ? "border-rose-500/60 text-rose-300"
                        : "border-slate-800 text-emerald-300/90"
                    }`}
                  >
                    {bundle.ciphertextHex}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 block">
                    ML-DSA-65 HYBRID BINDING TAG (SHA-256)
                  </span>
                  <div className="p-2 rounded bg-slate-950 border border-slate-800 text-cyan-300/80 break-all">
                    {bundle.pqc.mlDsaBindingTag}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => handleVerify(bundle)}
                  disabled={busy}
                  className="py-2 rounded-lg text-xs font-mono font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 hover:bg-emerald-500/30 transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  Verify &amp; Decrypt
                </button>
                <button
                  onClick={handleTamper}
                  disabled={busy}
                  className="py-2 rounded-lg text-xs font-mono font-semibold bg-rose-500/20 text-rose-200 border border-rose-400/40 hover:bg-rose-500/30 transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <FileWarning className="w-3.5 h-3.5" />
                  Inject 1-Bit Tamper
                </button>
              </div>

              {verification && (
                <div
                  className={`p-3.5 rounded-lg border text-xs font-mono space-y-2 ${
                    verification.valid
                      ? "bg-emerald-950/25 border-emerald-500/40 text-emerald-200"
                      : "bg-rose-950/30 border-rose-500/50 text-rose-200"
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {verification.valid ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ALL CRYPTOGRAPHIC CHECKS PASSED — BUNDLE AUTHENTIC
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="w-4 h-4 text-rose-400" />
                        TAMPER DETECTED — BUNDLE REJECTED &amp; QUARANTINED
                      </>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[10px]">
                    <span>
                      ECDSA-P256:{" "}
                      <strong>{verification.signatureValid ? "OK" : "FAIL"}</strong>
                    </span>
                    <span>
                      ML-DSA-65:{" "}
                      <strong>{verification.pqcBindingValid ? "OK" : "FAIL"}</strong>
                    </span>
                    <span>
                      AES-GCM TAG:{" "}
                      <strong>{verification.aeadIntegrityValid ? "OK" : "FAIL"}</strong>
                    </span>
                  </div>
                  {verification.valid && verification.decryptedPayload ? (
                    <div className="p-2.5 rounded bg-slate-950/80 border border-emerald-500/30 text-slate-100">
                      {verification.decryptedPayload}
                    </div>
                  ) : (
                    <div className="text-rose-300">{verification.failureReason}</div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
