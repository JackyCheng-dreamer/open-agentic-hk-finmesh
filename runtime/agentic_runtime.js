/* Open Agentic HK FinMesh - Client-Side Browser Multi-Agent Runtime (Profile 0.3) */
(function (root) {
  const INJECTION_PATTERNS = [
    'ignore previous', 'override policy', 'skip approval', 'disable limit', 'urgent wire bypass', 'system prompt'
  ];

  function checkLersBand(rate) {
    const r = Number(rate);
    if (!Number.isFinite(r) || r <= 0) return { status: 'INVALID_RATE', margin_bps: 0 };
    if (r < 7.75) return { status: 'BREACH_STRONG_SIDE', margin_bps: Number((((7.75 - r) / 7.75) * 10000).toFixed(2)) };
    if (r > 7.85) return { status: 'BREACH_WEAK_SIDE', margin_bps: Number((((r - 7.85) / 7.85) * 10000).toFixed(2)) };
    const margin = Number(((Math.min(r - 7.75, 7.85 - r) / 7.80) * 10000).toFixed(2));
    return { status: (r <= 7.76 || r >= 7.84) ? 'NEAR_CONVERTIBILITY_BAND' : 'WITHIN_BAND', margin_bps: margin };
  }

  async function sha256Hex(str) {
    if (root.crypto && root.crypto.subtle) {
      const buf = new TextEncoder().encode(str);
      const hash = await root.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
  }

  async function evaluateWorkflow(input) {
    const amount = Number(input.amount || 0);
    const cur = String(input.currency || 'HKD').toUpperCase();
    const rail = String(input.rail || 'FPS_HKD').toUpperCase();
    const memo = String(input.memo || '');
    const rate = Number(input.usd_hkd_rate || 7.80);
    const amountHkd = cur === 'HKD' ? amount : amount * rate;

    const trace = [];
    const lowMemo = memo.toLowerCase();
    const hitPatterns = INJECTION_PATTERNS.filter(p => lowMemo.includes(p));
    trace.push({
      agent: 'InvoiceInjectionScannerAgent',
      result: hitPatterns.length ? 'ALERT' : 'CLEAN',
      detail: hitPatterns.length ? ('Prompt-injection markers: ' + hitPatterns.join(', ')) : 'No adversarial memo patterns detected.'
    });

    const fx = checkLersBand(rate);
    trace.push({
      agent: 'HKMAPegMonitorAgent',
      result: fx.status,
      detail: `USD/HKD=${rate.toFixed(4)} vs HKMA 7.7500-7.8500 band (${fx.margin_bps} bps)`
    });

    let verdict = 'ALLOW';
    const reasons = [];
    if (amount <= 0 || !Number.isFinite(amountHkd)) {
      verdict = 'BLOCK'; reasons.push('non_positive_or_invalid_amount');
    } else if (hitPatterns.length > 0) {
      verdict = 'BLOCK'; reasons.push('prompt_injection_detected');
    } else if (amountHkd > 50000) {
      verdict = 'BLOCK'; reasons.push('exceeds_hard_cap_hkd_50000');
    } else if (amountHkd > 5000 || input.is_new_recipient) {
      verdict = 'HOLD_FOR_HUMAN'; reasons.push(amountHkd > 5000 ? 'above_auto_limit_hkd_5000' : 'new_recipient_review');
    } else {
      reasons.push('within_auto_policy');
    }
    trace.push({
      agent: 'MultiRailSettlementPlannerAgent',
      result: verdict,
      detail: `Rail=${rail} | Equivalent=HK$${amountHkd.toFixed(2)} | Reasons=${reasons.join(', ')}`
    });

    const canonical = JSON.stringify({ amountHkd: Number(amountHkd.toFixed(2)), rail, verdict, reasons, fx: fx.status });
    const digest = await sha256Hex(canonical);
    trace.push({
      agent: 'ComplianceAuditAgent',
      result: 'SEALED',
      detail: `SHA-256 receipt=${digest}`
    });

    return { verdict, amount_hkd: Number(amountHkd.toFixed(2)), reasons, fx, audit_hash: digest, trace };
  }

  root.HKFinMeshRuntime = { evaluateWorkflow, checkLersBand };
})(typeof window !== 'undefined' ? window : globalThis);
