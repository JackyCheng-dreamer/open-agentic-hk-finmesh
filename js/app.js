import { FinMeshData } from "./finmesh-data.js";

export class App {
  static settlements = FinMeshData.SEED_SETTLEMENTS.map(s => ({ ...s }));
  static nextSeq = 100;
  static MAX_SETTLEMENTS = 500;

  static renderRails(list) {
    const box = document.getElementById("rail-list");
    if (!box) return;
    box.replaceChildren();
    for (const r of list) {
      const card = document.createElement("div");
      card.className = "card";
      const h = document.createElement("h3"); h.textContent = r.name;
      const m = document.createElement("div"); m.className = "meta"; m.textContent = `${r.id} · ${r.feeBps} bps + HK$${r.fixedHkd}`;
      const p = document.createElement("div"); p.textContent = `Limits: HK$${r.minHkd.toLocaleString()} – HK$${r.maxHkd.toLocaleString()} · ${r.eta}`;
      card.append(h, m, p);
      box.appendChild(card);
    }
  }

  static populateSelects() {
    const sel = document.getElementById("q-rail");
    if (!sel || sel.options.length > 0) return;
    for (const r of FinMeshData.RAILS) {
      const o = document.createElement("option");
      o.value = r.id;
      o.textContent = `${r.id} — ${r.name}`;
      sel.appendChild(o);
    }
  }

  static lookUp(code) {
    const norm = String(code || "").trim().toUpperCase();
    const s = App.settlements.find(x => x.code === norm);
    if (!s) return { ok: false, reason: `No settlement found for "${norm}". Try FM-2027A or FM-2027B.` };
    return { ok: true, settlement: { ...s } };
  }

  static placeSettlement({ railId, counterpartyId, amountHkd, usdHkdRate = 7.80, memo = "" }) {
    const out = typeof document !== "undefined" ? document.getElementById("confirmation") : null;
    const fail = (res) => { if (out) { out.hidden = true; out.textContent = ""; } return res; };
    const q = FinMeshData.quote({ railId, amountHkd, usdHkdRate });
    if (!q.ok) return fail(q);
    const cp = String(counterpartyId || "").trim().toUpperCase();
    if (!cp || !/^[A-Z0-9-]{3,40}$/.test(cp)) return fail({ ok: false, reason: "Counterparty ID must be 3-40 letters, digits, or hyphens (e.g. HK-LEI-001)." });
    if (cp.startsWith("OFF-UNV")) return fail({ ok: false, reason: `Counterparty ${cp} is blocked by risk policy.` });
    const status = q.stepUpRequired ? "PENDING_STEP_UP_REVIEW" : "BOOKED";
    const code = `FM-${App.nextSeq++}`;
    const rec = { code, railId: q.railId, counterpartyId: cp, amountHkd: q.amountHkd, feeHkd: q.feeHkd, status, cancelFeeHkd: q.cancelFeeHkd, memo: String(memo || "").slice(0, 120) };
    if (App.settlements.length >= App.MAX_SETTLEMENTS) App.settlements.shift();
    App.settlements.push(rec);
    if (out) {
      out.hidden = false;
      out.classList.toggle("error", status !== "BOOKED");
      out.textContent = `Simulated settlement ${code} (${status}): HK$${q.amountHkd.toLocaleString()} via ${q.railId} to ${cp} (fee HK$${q.feeHkd}).`;
    }
    return { ok: true, settlement: rec, quote: q };
  }

  static cancelSettlement(code) {
    const norm = String(code || "").trim().toUpperCase();
    const s = App.settlements.find(x => x.code === norm);
    if (!s) return { ok: false, reason: `No settlement found for "${norm}".` };
    if (s.status === "CANCELLED") return { ok: false, reason: `Settlement ${norm} is already cancelled.` };
    s.status = "CANCELLED";
    return { ok: true, code: s.code, status: s.status, appliedCancelFeeHkd: s.cancelFeeHkd };
  }

  static fillForm({ railId, counterpartyId, amountHkd, usdHkdRate = 7.80, memo = "" }) {
    const amt = amountHkd === undefined ? 1000 : amountHkd;
    const targetRail = railId || "FPS_HKD";
    const q = FinMeshData.quote({ railId: targetRail, amountHkd: amt, usdHkdRate });
    const qBox = typeof document !== "undefined" ? document.getElementById("quote-out") : null;
    if (!q.ok) {
      if (qBox) { qBox.classList.add("error"); qBox.textContent = q.reason; }
      return q;
    }
    if (typeof document !== "undefined") {
      if (railId && document.getElementById("q-rail")) document.getElementById("q-rail").value = railId;
      if (counterpartyId !== undefined && document.getElementById("q-cp")) document.getElementById("q-cp").value = String(counterpartyId);
      if (document.getElementById("q-amt")) document.getElementById("q-amt").value = String(amt);
      if (usdHkdRate !== undefined && document.getElementById("q-fx")) document.getElementById("q-fx").value = String(usdHkdRate);
      if (memo && document.getElementById("q-memo")) document.getElementById("q-memo").value = String(memo);
    }
    if (qBox) {
      qBox.classList.remove("error");
      qBox.textContent = `Quote: HK$${q.amountHkd.toLocaleString()} + Fee HK$${q.feeHkd} = Total HK$${q.totalHkd.toLocaleString()} (USD $${q.usdEquivalent}) · ${q.lersBandStatus}`;
    }
    return q;
  }

  static previewQuote() {
    const rEl = document.getElementById("q-rail");
    const aEl = document.getElementById("q-amt");
    const fEl = document.getElementById("q-fx");
    const qBox = document.getElementById("quote-out");
    if (!rEl || !aEl || !fEl || !qBox) return;
    const q = FinMeshData.quote({ railId: rEl.value, amountHkd: Number(aEl.value), usdHkdRate: Number(fEl.value) });
    qBox.classList.toggle("error", !q.ok);
    qBox.textContent = q.ok
      ? `Quote: HK$${q.amountHkd.toLocaleString()} + Fee HK$${q.feeHkd} = Total HK$${q.totalHkd.toLocaleString()} (USD $${q.usdEquivalent}) · ${q.lersBandStatus}${q.stepUpRequired ? " · STEP-UP REVIEW" : ""}`
      : q.reason;
  }

  static start() {
    App.populateSelects();
    App.renderRails(FinMeshData.RAILS);
    ["q-rail", "q-amt", "q-fx"].forEach(id => {
      const node = document.getElementById(id);
      if (node) { node.addEventListener("input", App.previewQuote); node.addEventListener("change", App.previewQuote); }
    });
    const qForm = document.getElementById("quote-form");
    if (qForm) {
      qForm.addEventListener("submit", ev => {
        ev.preventDefault();
        const res = App.placeSettlement({
          railId: document.getElementById("q-rail").value,
          counterpartyId: document.getElementById("q-cp").value,
          amountHkd: Number(document.getElementById("q-amt").value),
          usdHkdRate: Number(document.getElementById("q-fx").value),
          memo: document.getElementById("q-memo").value,
        });
        const qBox = document.getElementById("quote-out");
        qBox.classList.toggle("error", !res.ok);
        qBox.textContent = res.ok
          ? `${res.settlement.status} ${res.settlement.code} · Total HK$${res.quote.totalHkd.toLocaleString()} · ${res.quote.lersBandStatus}`
          : res.reason;
      });
    }
    const mForm = document.getElementById("manage-form");
    if (mForm) {
      mForm.addEventListener("submit", ev => {
        ev.preventDefault();
        const res = App.lookUp(document.getElementById("m-code").value);
        const mBox = document.getElementById("manage-out");
        mBox.classList.toggle("error", !res.ok);
        mBox.textContent = res.ok
          ? `${res.settlement.code} | ${res.settlement.railId} | HK$${res.settlement.amountHkd.toLocaleString()} | To: ${res.settlement.counterpartyId} | Status: ${res.settlement.status}`
          : res.reason;
      });
    }
  }
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", App.start);
}
