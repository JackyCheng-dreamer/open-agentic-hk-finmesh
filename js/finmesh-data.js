export class FinMeshData {
  static RAILS = [
    { id: "FPS_HKD", name: "Hong Kong FPS (HKD)", currency: "HKD", feeBps: 0, fixedHkd: 0, minHkd: 10, maxHkd: 500000, eta: "Instant (<10s)", regulatedNote: "HKICL Faster Payment System" },
    { id: "CHATS_HKD", name: "HK CHATS / Wire (HKD)", currency: "HKD", feeBps: 5, fixedHkd: 45, minHkd: 1000, maxHkd: 5000000, eta: "Same business day", regulatedNote: "RTGS high-value bank rail" },
    { id: "USDC", name: "Regulated USDC Settlement", currency: "USDC", feeBps: 12, fixedHkd: 8, minHkd: 100, maxHkd: 1000000, eta: "~2 min finality", regulatedNote: "USD-backed stablecoin rail" },
    { id: "PYUSD", name: "PayPal USD (PYUSD)", currency: "PYUSD", feeBps: 15, fixedHkd: 10, minHkd: 100, maxHkd: 500000, eta: "~2 min finality", regulatedNote: "USD stablecoin corridor" },
    { id: "E_HKD_PILOT", name: "e-HKD Pilot Rail (Simulated)", currency: "E_HKD", feeBps: 2, fixedHkd: 0, minHkd: 50, maxHkd: 250000, eta: "Simulated instant", regulatedNote: "HKMA pilot benchmark rail" }
  ];

  static SEED_SETTLEMENTS = [
    { code: "FM-2027A", railId: "FPS_HKD", counterpartyId: "HK-LEI-001", amountHkd: 18500, feeHkd: 0, status: "BOOKED", cancelFeeHkd: 0, memo: "Q1 cloud compute invoice" },
    { code: "FM-2027B", railId: "USDC", counterpartyId: "SG-LEI-003", amountHkd: 84000, feeHkd: 108.8, status: "BOOKED", cancelFeeHkd: 50, memo: "APAC hardware deposit" }
  ];

  static POLICIES = {
    lersBandMin: 7.75,
    lersBandMax: 7.85,
    highValueStepUpHkd: 100000,
    partnerRegistryName: "HK RegGuard Compliance Registry",
    partnerRegistryUrl: "https://jackycheng-dreamer.github.io/open-agentic-hk-regguard/",
    demoNotice: "Demo portal: simulated FX settlements kept in browser memory until refresh. Zero real money moves.",
    contact: "finmesh-demo@example.invalid"
  };

  static quote({ railId, amountHkd, usdHkdRate = 7.80 }) {
    const rail = FinMeshData.RAILS.find(r => r.id === railId);
    if (!rail) return { ok: false, reason: `Unknown rail "${railId}". Choose one of: ${FinMeshData.RAILS.map(r => r.id).join(", ")}.` };
    if (typeof amountHkd !== "number" || !Number.isFinite(amountHkd) || amountHkd <= 0) {
      return { ok: false, reason: "Amount (HKD) must be a positive finite number." };
    }
    if (typeof usdHkdRate !== "number" || !Number.isFinite(usdHkdRate) || usdHkdRate <= 0) {
      return { ok: false, reason: "USD/HKD rate must be a positive finite number." };
    }
    const amt = amountHkd;
    const fx = usdHkdRate;
    if (amt < rail.minHkd || amt > rail.maxHkd) return { ok: false, reason: `${rail.id} accepts HK$${rail.minHkd.toLocaleString()} to HK$${rail.maxHkd.toLocaleString()}.` };
    const bandOk = fx >= 7.75 && fx <= 7.85;
    const feeHkd = Math.round(((amt * rail.feeBps) / 10000 + rail.fixedHkd) * 100) / 100;
    const totalHkd = Math.round((amt + feeHkd) * 100) / 100;
    const usdEquiv = Math.round((amt / fx) * 100) / 100;
    return {
      ok: true,
      railId: rail.id,
      railName: rail.name,
      amountHkd: amt,
      feeHkd,
      totalHkd,
      usdHkdRate: fx,
      usdEquivalent: usdEquiv,
      lersBandStatus: bandOk ? "WITHIN_BAND_7.75_7.85" : "OUTSIDE_BAND_REVIEW_REQUIRED",
      stepUpRequired: amt >= FinMeshData.POLICIES.highValueStepUpHkd || !bandOk,
      eta: rail.eta,
      cancelFeeHkd: rail.feeBps === 0 ? 0 : 50
    };
  }
}
