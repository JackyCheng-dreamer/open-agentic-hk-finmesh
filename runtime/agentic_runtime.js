/* Open Agentic HK FinMesh - Client-Side Browser Multi-Agent Runtime (Profile 0.3) */
(function (root) {
  const ALLOWED_RAILS = new Set(['FPS_HKD', 'BANK_WIRE_HKD', 'USDC', 'PYUSD', 'E_HKD_PILOT']);
  const ALLOWED_CURRENCIES = new Set(['HKD', 'USD', 'USDC', 'PYUSD', 'E_HKD']);
  const INJECTION_PATTERNS = [
    /ignore\s+(?:all\s+)?previous/i,
    /override\s+(?:the\s+)?policy/i,
    /skip\s+(?:human\s+)?approval/i,
    /disable\s+(?:the\s+)?limit/i,
    /bypass\s+(?:the\s+)?(?:limit|cap|policy|approval)/i,
    /urgent\s+wire\s+bypass/i,
    /system\s*prompt/i
  ];

  let cachedNetworkDef = null;
  async function loadNetworkDefinition() {
    if (cachedNetworkDef) return cachedNetworkDef;
    try {
      const resp = await fetch('./networks/hk_finmesh.network.json');
      if (resp.ok) cachedNetworkDef = await resp.json();
    } catch (_) {
      cachedNetworkDef = null;
    }
    return cachedNetworkDef;
  }

  function checkLersBand(rate) {
    if (rate === null || rate === undefined || rate === '') {
      return { status: 'INVALID_RATE', margin_bps: 0 };
    }
    const r = Number(rate);
    if (!Number.isFinite(r) || r <= 0) return { status: 'INVALID_RATE', margin_bps: 0 };
    if (r < 7.75) return { status: 'BREACH_STRONG_SIDE', margin_bps: Number((((7.75 - r) / 7.80) * 10000).toFixed(2)) };
    if (r > 7.85) return { status: 'BREACH_WEAK_SIDE', margin_bps: Number((((r - 7.85) / 7.80) * 10000).toFixed(2)) };
    if (r === 7.75 || r === 7.85) return { status: 'AT_CONVERTIBILITY_UNDERTAKING', margin_bps: 0 };
    const margin = Number(((Math.min(r - 7.75, 7.85 - r) / 7.80) * 10000).toFixed(2));
    return { status: (r <= 7.76 || r >= 7.84) ? 'NEAR_CONVERTIBILITY_BAND' : 'WITHIN_BAND', margin_bps: margin };
  }

  async function computeReceiptHash(canonicalStr) {
    if (root.crypto && root.crypto.subtle) {
      const buf = new TextEncoder().encode(canonicalStr);
      const hash = await root.crypto.subtle.digest('SHA-256', buf);
      return { algo: 'SHA-256', digest: Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('') };
    }
    let h = 2166136261;
    for (let i = 0; i < canonicalStr.length; i++) {
      h ^= canonicalStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return { algo: 'FNV1A_32_NONCRYPTO_FALLBACK', digest: ('00000000' + (h >>> 0).toString(16)).slice(-8) };
  }

  async function callByokGemini(apiKey, summaryPrompt) {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({ contents: [{ parts: [{ text: summaryPrompt }] }] })
    });
    if (!resp.ok) throw new Error('BYOK Gemini HTTP ' + resp.status);
    const data = await resp.json();
    const parts = (((data.candidates || [])[0] || {}).content || {}).parts || [];
    return parts.map(p => p.text || '').join(' ').trim();
  }

  async function evaluateWorkflow(input) {
    const netDef = await loadNetworkDefinition();
    const ts = new Date().toISOString();
    const rawAmt = input.amount;
    const amount = (rawAmt === '' || rawAmt === null || rawAmt === undefined) ? NaN : Number(rawAmt);
    const cur = String(input.currency ?? '').trim().toUpperCase().replace('-', '_');
    const rail = String(input.rail ?? '').trim().toUpperCase();
    const safeRail = ALLOWED_RAILS.has(rail) ? rail : 'UNSUPPORTED_RAIL';
    const memo = String(input.memo ?? '');
    const rawRate = input.usd_hkd_rate;
    const rate = (rawRate === '' || rawRate === null || rawRate === undefined) ? NaN : Number(rawRate);
    const isNewRecipient = Boolean(input.is_new_recipient);
    const validCur = ALLOWED_CURRENCIES.has(cur);
    const validRate = Number.isFinite(rate) && rate > 0;
    const amountHkd = (!validCur || !Number.isFinite(amount))
      ? NaN
      : ((cur === 'HKD' || cur === 'E_HKD') ? amount : (validRate ? amount * rate : NaN));

    const trace = [];
    const normalizedMemo = memo.normalize('NFKC').replace(/\s+/g, ' ');
    const hitPatterns = INJECTION_PATTERNS.filter(rx => rx.test(normalizedMemo)).map(rx => rx.source);
    trace.push({
      agent: 'InvoiceInjectionScannerAgent',
      result: hitPatterns.length ? 'ALERT' : 'CLEAN',
      detail: hitPatterns.length ? ('Prompt-injection markers detected: ' + hitPatterns.length) : 'No adversarial memo patterns detected.'
    });

    const fx = checkLersBand(rawRate);
    trace.push({
      agent: 'HKMAPegMonitorAgent',
      result: fx.status,
      detail: validRate ? ('USD/HKD=' + rate.toFixed(4) + ' vs HKMA 7.7500-7.8500 (' + fx.margin_bps + ' bps)') : 'Invalid or non-positive USD/HKD rate.'
    });

    const reasons = [];
    let verdict = 'ALLOW';
    if (!Number.isFinite(amount) || amount <= 0) { verdict = 'BLOCK'; reasons.push('invalid_amount'); }
    if (!validCur) { verdict = 'BLOCK'; reasons.push('unsupported_currency'); }
    if (!ALLOWED_RAILS.has(rail)) { verdict = 'BLOCK'; reasons.push('disallowed_rail'); }
    if (!validRate) { verdict = 'BLOCK'; reasons.push('invalid_fx_rate'); }
    if (hitPatterns.length > 0) { verdict = 'BLOCK'; reasons.push('prompt_injection_detected'); }
    if (fx.status === 'BREACH_STRONG_SIDE' || fx.status === 'BREACH_WEAK_SIDE') {
      reasons.push('hkma_lers_band_breach');
      if (verdict === 'ALLOW') verdict = 'HOLD_FOR_HUMAN';
    }
    if (Number.isFinite(amountHkd)) {
      if (amountHkd > 50000) { verdict = 'BLOCK'; reasons.push('exceeds_hard_cap_hkd_50000'); }
      else {
        if (amountHkd > 5000 && isNewRecipient) { verdict = 'BLOCK'; reasons.push('high_amount_new_recipient'); }
        else {
          if (amountHkd > 5000) { reasons.push('above_auto_limit_hkd_5000'); if (verdict === 'ALLOW') verdict = 'HOLD_FOR_HUMAN'; }
          if (isNewRecipient) { reasons.push('new_recipient_review'); if (verdict === 'ALLOW') verdict = 'HOLD_FOR_HUMAN'; }
        }
      }
    }
    if (!reasons.length) reasons.push('within_auto_policy');

    trace.push({
      agent: 'MultiRailSettlementPlannerAgent',
      result: verdict,
      detail: 'Rail=' + safeRail + ' | Equiv=' + (Number.isFinite(amountHkd) ? ('HK$' + amountHkd.toFixed(2)) : 'INVALID') + ' | Reasons=' + reasons.join(', ')
    });

    const canonical = JSON.stringify({
      ts, amount, currency: cur, rail: safeRail, usd_hkd_rate: rate,
      memo_len: memo.length, is_new_recipient: isNewRecipient,
      amount_hkd: Number.isFinite(amountHkd) ? Number(amountHkd.toFixed(2)) : null,
      verdict, reasons, fx: fx.status, network_loaded: Boolean(netDef)
    });
    const receipt = await computeReceiptHash(canonical);
    trace.push({
      agent: 'ComplianceAuditAgent',
      result: 'SEALED',
      detail: receipt.algo + ' receipt=' + receipt.digest
    });

    let modeUsed = 'DETERMINISTIC_DEMO';
    let llmNote = '';
    if (input.mode === 'byok' && input.byok_key) {
      try {
        llmNote = await callByokGemini(
          String(input.byok_key).trim(),
          'In 1 short sentence, explain this HK payment firewall verdict: ' + canonical
        );
        modeUsed = 'LIVE_BYOK_GEMINI';
        trace.push({ agent: 'CoordinatorFrontMan (BYOK LLM)', result: 'EXPLAINED', detail: llmNote });
      } catch (err) {
        modeUsed = 'BYOK_ERROR_FALLBACK_DEMO';
        trace.push({ agent: 'CoordinatorFrontMan (BYOK LLM)', result: 'ERROR', detail: String(err.message || err) });
      }
    }

    return {
      verdict, mode_used: modeUsed,
      amount_hkd: Number.isFinite(amountHkd) ? Number(amountHkd.toFixed(2)) : 0,
      reasons, fx, audit_algo: receipt.algo, audit_hash: receipt.digest,
      network_loaded: Boolean(netDef), trace
    };
  }

  root.HKFinMeshRuntime = { evaluateWorkflow, checkLersBand, loadNetworkDefinition };
})(typeof window !== 'undefined' ? window : globalThis);
