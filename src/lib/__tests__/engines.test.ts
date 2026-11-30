import assert from "node:assert/strict";
import {
  ALL_INVARIANTS,
  SCENARIO_PRESETS,
  repairCostSearch,
  runCdt,
} from "../cdt-engine";
import {
  sealMeshBundle,
  tamperCiphertext,
  verifyAndOpenBundle,
} from "../pqc-dtn";
import { runBB84Simulation } from "../bb84-qkd";
import {
  computeAdaptiveRoute,
  createDefaultTopology,
} from "../multidomain-router";
import {
  createSudarshanGrid,
  healAndReconcileGrid,
  partitionGrid,
  recordObservation,
  toggleByzantineNode,
} from "../sudarshan-crdt";
import {
  advancePqcRatchet,
  evaluateMoscaRisk,
  simulateZeroTrustBlock,
} from "../pqc-cybersoc";
import {
  activateSubscriptionWithLicense,
  authenticateUser,
  createPasswordResetToken,
  generateLicenseKey,
  registerUser,
  resetPasswordWithToken,
  verifyLicenseKey,
} from "../auth-store";

async function main() {
  console.log("=== 1. NULLMESH v0 CDT Formal Verification Parity Tests ===");
  const killer = SCENARIO_PRESETS.find((p) => p.id === "killer-demo")!;
  const killerRes = runCdt(
    killer.contracts,
    killer.invariantIds.map((id) => ALL_INVARIANTS[id]),
    killer.t0,
    killer.tEnd
  );
  assert.equal(killerRes.tStar, 12, "Killer demo must break at t*=12");
  assert.equal(killerRes.horizon, 12, "Killer demo horizon must be H=12");
  assert.deepEqual(killerRes.firstViolated, ["INV-003"]);
  assert.equal(killerRes.ticks[11].worldCount, 1);
  assert.equal(killerRes.ticks[11].guaranteed, true);
  assert.equal(killerRes.ticks[12].worldCount, 4);
  assert.equal(killerRes.ticks[12].guaranteed, false);
  assert.deepEqual(killerRes.causeWorld, {
    A: "claim:alpha",
    B: "claim:alpha",
    C: "idle",
  });

  const killerRepair = repairCostSearch(
    killer.contracts,
    killer.invariantIds.map((id) => ALL_INVARIANTS[id]),
    killer.t0,
    killer.tEnd,
    killer.hTarget,
    killer.fallbackTime
  );
  assert.ok(killerRepair, "Killer demo repair must exist");
  assert.equal(killerRepair.cost, 2, "Cheapest repair must cost 2");
  const patchedRes = runCdt(
    killerRepair.patchedContracts,
    killer.invariantIds.map((id) => ALL_INVARIANTS[id]),
    killer.t0,
    killer.tEnd
  );
  assert.equal(patchedRes.tStar, null, "Repaired horizon must remain open");

  // Reserve collision v0 parity
  const reserve = SCENARIO_PRESETS.find((p) => p.id === "reserve-collision")!;
  const reserveRes = runCdt(
    reserve.contracts,
    reserve.invariantIds.map((id) => ALL_INVARIANTS[id]),
    reserve.t0,
    reserve.tEnd
  );
  assert.equal(reserveRes.tStar, 8, "Reserve collision must break at t*=8");
  assert.deepEqual(reserveRes.firstViolated, ["INV-007"]);

  // Extended real-world presets
  for (const presetId of ["medevac-uav-blackout", "microgrid-blackstart"]) {
    const preset = SCENARIO_PRESETS.find((p) => p.id === presetId)!;
    const invs = preset.invariantIds.map((id) => ALL_INVARIANTS[id]);
    const res = runCdt(preset.contracts, invs, preset.t0, preset.tEnd);
    assert.ok(res.tStar !== null, `${presetId} should detect divergence`);
    const rep = repairCostSearch(
      preset.contracts,
      invs,
      preset.t0,
      preset.tEnd,
      preset.hTarget,
      preset.fallbackTime
    );
    assert.ok(rep !== null, `${presetId} should synthesize minimal repair`);
    const post = runCdt(rep.patchedContracts, invs, preset.t0, preset.tEnd);
    assert.equal(post.tStar, null, `${presetId} repair must restore open horizon`);
  }
  console.log("  [PASS] CDT v0 parity + extended scenarios verified.");

  console.log("=== 2. Hybrid PQC + AES-256-GCM DTN Vault Tests ===");
  const bundle = await sealMeshBundle({
    sourceNode: "CMD-HQ",
    destinationNode: "EDGE-FWD",
    priority: "FLASH",
    payload: "MEDEVAC CORRIDOR EAST CLEARED — AUTHORIZE LANDING PAD-1",
  });
  const okReport = await verifyAndOpenBundle(bundle);
  assert.equal(okReport.valid, true);
  assert.equal(
    okReport.decryptedPayload,
    "MEDEVAC CORRIDOR EAST CLEARED — AUTHORIZE LANDING PAD-1"
  );
  const tampered = tamperCiphertext(bundle);
  const badReport = await verifyAndOpenBundle(tampered);
  assert.equal(badReport.valid, false, "Tampered ciphertext must be rejected");
  assert.equal(badReport.decryptedPayload, null);
  console.log("  [PASS] Real AES-256-GCM + ECDSA/ML-DSA-65 tamper rejection verified.");

  console.log("=== 3. BB84 QKD & QBER Failover Tests ===");
  const cleanQkd = runBB84Simulation({
    photonCount: 1024,
    eveInterceptRate: 0,
    channelNoise: 0.01,
    seed: 42,
  });
  assert.equal(cleanQkd.posture, "QKD_SECURE");
  assert.equal(cleanQkd.activeTransport, "OPTICAL_QKD_HYBRID");
  assert.ok(cleanQkd.amplifiedKeyHex !== null);

  const attackedQkd = runBB84Simulation({
    photonCount: 1024,
    eveInterceptRate: 0.85,
    channelNoise: 0.01,
    seed: 42,
  });
  assert.equal(attackedQkd.posture, "COMPROMISED_FAILOVER_PQC");
  assert.equal(attackedQkd.activeTransport, "ML_KEM_768_TACTICAL_RF");
  assert.equal(attackedQkd.amplifiedKeyHex, null);
  console.log("  [PASS] BB84 QBER Shor-Preskill 11% bound & PQC failover verified.");

  console.log("=== 4. Multi-Domain Adaptive Router & STANAG 5066 Fallback Tests ===");
  const { nodes, links } = createDefaultTopology();
  const rOpt = computeAdaptiveRoute({
    nodes,
    links,
    sourceId: "CMD-HQ",
    destId: "EDGE-FWD",
    payloadBytes: 250_000,
    priority: "FLASH",
  });
  assert.equal(rOpt.bottleneckDomain, "OPTICAL_ISL");

  // Sever optical -> must fail over to Tactical RF
  const noOptLinks = links.map((l) =>
    l.domain === "OPTICAL_ISL" ? { ...l, status: "QBER_ABORTED" as const } : l
  );
  const rRf = computeAdaptiveRoute({
    nodes,
    links: noOptLinks,
    sourceId: "CMD-HQ",
    destId: "EDGE-FWD",
    payloadBytes: 250_000,
    priority: "FLASH",
  });
  assert.equal(rRf.bottleneckDomain, "TACTICAL_RF");

  // Jam RF as well -> must fail over to HF/STANAG 5066 with 94% semantic delta compression
  const hfOnlyLinks = noOptLinks.map((l) =>
    l.domain === "TACTICAL_RF" ? { ...l, status: "JAMMED" as const } : l
  );
  const rHf = computeAdaptiveRoute({
    nodes,
    links: hfOnlyLinks,
    sourceId: "CMD-HQ",
    destId: "EDGE-FWD",
    payloadBytes: 250_000,
    priority: "FLASH",
  });
  assert.equal(rHf.bottleneckDomain, "HF_STANAG_5066");
  assert.equal(rHf.compressionMode, "HF_SEMANTIC_DELTA_94PCT");

  // Sever HF as well -> DTN Store-and-Forward Custody
  const blackoutLinks = hfOnlyLinks.map((l) => ({ ...l, status: "SEVERED" as const }));
  const rBlackout = computeAdaptiveRoute({
    nodes,
    links: blackoutLinks,
    sourceId: "CMD-HQ",
    destId: "EDGE-FWD",
    payloadBytes: 250_000,
    priority: "FLASH",
  });
  assert.equal(rBlackout.reachable, false);
  assert.equal(rBlackout.custodyMode, "DTN_STORE_AND_FORWARD_CUSTODY");
  console.log("  [PASS] Multi-domain ISL -> RF -> HF/STANAG 5066 -> DTN Custody verified.");

  console.log("=== 5. Sudarshan Chakra CRDT & Byzantine Quarantine Tests ===");
  let grid = createSudarshanGrid();
  grid = partitionGrid(grid, 3);
  grid = toggleByzantineNode(grid, "SC-E-04");
  grid = recordObservation(grid, "SC-N-01", "TRK-101", "Unidentified Drone Swarm North", "CRITICAL");
  grid = recordObservation(grid, "SC-S-07", "TRK-202", "RF Jammer Beacon South", "HIGH");
  grid = recordObservation(grid, "SC-E-04", "TRK-999", "SPOOFED FALSE ALL-CLEAR", "CRITICAL");
  const { nodes: healed, report } = healAndReconcileGrid(grid);
  assert.equal(report.converged, true);
  assert.equal(report.uniqueVerifiedAlerts, 2, "Both honest island alerts must survive");
  assert.deepEqual(report.quarantinedNodes, ["SC-E-04"]);
  const honestCounts = new Set(
    healed.filter((n) => !n.quarantined).map((n) => Object.keys(n.observations).length)
  );
  assert.deepEqual(Array.from(honestCounts), [2], "All honest nodes must converge identically");
  console.log("  [PASS] Sudarshan CRDT partition merge & Byzantine quarantine verified.");

  console.log("=== 6. PQC CyberSOC (Mosca HNDL, Double-Ratchet PCS, Firewall) Tests ===");
  const mosca = evaluateMoscaRisk({
    dataShelfLifeYears: 10,
    migrationYears: 3,
    quantumHorizonYears: 11,
  });
  assert.equal(mosca.collapseRisk, true);
  const ep1 = await advancePqcRatchet(null, false);
  const ep2 = await advancePqcRatchet({ ...ep1, compromised: true }, true);
  assert.equal(ep2.epoch, 2);
  assert.equal(ep2.healedByPcs, true);
  assert.notEqual(ep1.chainKeyFingerprint, ep2.chainKeyFingerprint);
  const fw = simulateZeroTrustBlock("CIPHER_DOWNGRADE");
  assert.equal(fw.action, "BLOCKED_AND_QUARANTINED");
  console.log("  [PASS] PQC CyberSOC Mosca, Double-Ratchet PCS, and Firewall verified.");

  console.log("=== 7. Auth, Forgot Password, Update Password & Paid License Gate Tests ===");
  const testEmail = `test-${Date.now()}@apolloaiglobalcompany.com`;
  const reg = registerUser({
    email: testEmail,
    mobile: "+1 555 019 2026",
    password: "InitialPassword123!",
  });
  assert.equal(reg.ok, true);
  if (reg.ok) {
    assert.equal(reg.user.subscriptionStatus, "UNPAID", "New users must start UNPAID");
  }
  assert.equal(
    authenticateUser({ email: testEmail, password: "WrongPassword" }).ok,
    false
  );
  assert.equal(
    authenticateUser({ email: testEmail, password: "InitialPassword123!" }).ok,
    true
  );

  // Forgot password -> reset token -> confirm mismatch rejected -> valid update accepted
  const resetReq = createPasswordResetToken(testEmail);
  assert.equal(resetReq.ok, true);
  if (resetReq.ok) {
    const mismatch = resetPasswordWithToken({
      token: resetReq.token,
      newPassword: "NewStrongPassword99!",
      confirmPassword: "DifferentPassword99!",
    });
    assert.equal(mismatch.ok, false, "Mismatched confirmation password must fail");

    const updated = resetPasswordWithToken({
      token: resetReq.token,
      newPassword: "NewStrongPassword99!",
      confirmPassword: "NewStrongPassword99!",
    });
    assert.equal(updated.ok, true);
  }
  assert.equal(
    authenticateUser({ email: testEmail, password: "InitialPassword123!" }).ok,
    false,
    "Old password must be invalidated"
  );
  assert.equal(
    authenticateUser({ email: testEmail, password: "NewStrongPassword99!" }).ok,
    true,
    "New password must authenticate"
  );

  // Strict paid gate: reject forged key, accept HMAC-signed license key
  assert.equal(
    activateSubscriptionWithLicense({
      email: testEmail,
      licenseKey: "NMD-ENT-FAKE-12345678",
    }).ok,
    false
  );
  const entKey = generateLicenseKey("ENTERPRISE_MULTIDOMAIN", "APOLLO01");
  const tacKey = generateLicenseKey("TACTICAL_COMMAND", "APOLLO01");
  assert.equal(verifyLicenseKey(entKey).valid, true);
  const activated = activateSubscriptionWithLicense({
    email: testEmail,
    licenseKey: entKey,
  });
  assert.equal(activated.ok, true);
  if (activated.ok) {
    assert.equal(activated.user.subscriptionStatus, "ACTIVE");
    assert.equal(activated.user.plan, "ENTERPRISE_MULTIDOMAIN");
  }
  console.log(`  [PASS] Auth, Forgot/Reset Password & Paid Gate verified.`);
  console.log(`  [INFO] Verified Enterprise Key: ${entKey}`);
  console.log(`  [INFO] Verified Tactical Key:   ${tacKey}`);

  console.log("\nALL NULLMESH DEFENSE V2 ENGINE TESTS PASSED!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
