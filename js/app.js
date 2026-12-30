import { FinMeshData } from "./finmesh-data.js";

export class App {
  static settlements = FinMeshData.SEED_SETTLEMENTS.map(s => ({ ...s }));
  static nextSeq = 100;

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
    const q = FinMeshData.quote({ railId, amountHkd, usdHkdRate });
    if (!q.ok) return q;
    const cp = String(counterpartyId || "").trim().toUpperCase();
    if (!cp) return { ok: false, reason: "counterpartyId is required (e.g. HK-LEI-001)." };
    if (cp.startsWith("OFF-UNV")) return { ok: false, reason: `Counterparty ${cp} is blocked by risk policy.` };
    const code = `FM-${App.nextSeq++}`;
    const rec = { code, railId: q.railId, counterpartyId: cp, amountHkd: q.amountHkd, feeHkd: q.feeHkd, status: "BOOKED", cancelFeeHkd: q.cancelFeeHkd, memo: String(memo || "").slice(0, 120) };
    App.settlements.push(rec);
    const out = document.getElementById("confirmation");
    if (out) { out.hidden = false; out.textContent = `Simulated settlement ${code} booked: HK$${q.amountHkd.toLocaleString()} via ${q.railId} to ${cp} (fee HK$${q.feeHkd}).`; }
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
    if (railId && document.getElementById("q-rail")) document.getElementById("q-rail").value = railId;
    if (counterpartyId && document.getElementById("q-cp")) document.getElementById("q-cp").value = counterpartyId;
    if (amountHkd !== undefined && document.getElementById("q-amt")) document.getElementById("q-amt").value = String(amountHkd);
    if (usdHkdRate !== undefined && document.getElementById("q-fx")) document.getElementById("q-fx").value = String(usdHkdRate);
    if (memo && document.getElementById("q-memo")) document.getElementById("q-memo").value = memo;
    const q = FinMeshData.quote({ railId: railId || "FPS_HKD", amountHkd: amountHkd || 1000, usdHkdRate });
    const qBox = document.getElementById("quote-out");
    if (qBox) qBox.textContent = q.ok ? `Quote: HK$${q.amountHkd.toLocaleString()} + Fee HK$${q.feeHkd} = Total HK$${q.totalHkd.toLocaleString()} (USD $${q.usdEquivalent}) · ${q.lersBandStatus}` : q.reason;
    return q;
  }

  static start() {
    App.populateSelects();
    App.renderRails(FinMeshData.RAILS);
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
        document.getElementById("quote-out").textContent = res.ok
          ? `Booked ${res.settlement.code} · Total HK$${res.quote.totalHkd.toLocaleString()} · ${res.quote.lersBandStatus}`
          : res.reason;
      });
    }
    const mForm = document.getElementById("manage-form");
    if (mForm) {
      mForm.addEventListener("submit", ev => {
        ev.preventDefault();
        const res = App.lookUp(document.getElementById("m-code").value);
        document.getElementById("manage-out").textContent = res.ok
          ? `${res.settlement.code} | ${res.settlement.railId} | HK$${res.settlement.amountHkd.toLocaleString()} | To: ${res.settlement.counterpartyId} | Status: ${res.settlement.status}`
          : res.reason;
      });
    }
  }
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", App.start);
}
