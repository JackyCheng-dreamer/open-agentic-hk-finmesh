import { FinMeshData } from "./js/finmesh-data.js";
import { App } from "./js/app.js";

const RAIL_IDS = FinMeshData.RAILS.map(r => r.id);

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_finmesh_state",
      description: "Read available Hong Kong settlement rails, fee schedules, seeded booking codes, demo note, and linked partner HK RegGuard URL.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: async () => ({
        ok: true,
        today: new Date().toISOString().slice(0, 10),
        rails: FinMeshData.RAILS,
        sampleBookingCodes: App.settlements.map(s => s.code),
        policies: FinMeshData.POLICIES,
      }),
    });
    actions.register({
      name: "get_settlement_policies",
      description: "Read HKMA 7.75-7.85 LERS band rules, step-up threshold, and cancellation fee policy.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: async () => ({ ok: true, ...FinMeshData.POLICIES }),
    });
    actions.register({
      name: "search_rails",
      description: "Filter settlement rails by currency or maximum fee bps.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {
          currency: { type: "string", enum: ["", "HKD", "USDC", "PYUSD", "E_HKD"] },
          maxFeeBps: { type: "number", minimum: 0, maximum: 500 }
        },
        additionalProperties: false
      },
      execute: async ({ currency = "", maxFeeBps = 500 } = {}) => {
        const rails = FinMeshData.RAILS.filter(r => (!currency || r.currency === currency) && r.feeBps <= maxFeeBps);
        return { ok: true, count: rails.length, rails };
      },
    });
    actions.register({
      name: "quote_settlement",
      description: "Quote exact HKD fee, total HKD, USD equivalent, and HKMA 7.75-7.85 LERS status for a settlement.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {
          railId: { type: "string", enum: RAIL_IDS },
          amountHkd: { type: "number", minimum: 1 },
          usdHkdRate: { type: "number", minimum: 1, maximum: 20 }
        },
        required: ["railId", "amountHkd"],
        additionalProperties: false
      },
      execute: async (args) => FinMeshData.quote(args),
    });
    actions.register({
      name: "fill_settlement_form",
      description: "Populate the settlement quote form on the page without submitting.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {
          railId: { type: "string", enum: RAIL_IDS },
          counterpartyId: { type: "string", maxLength: 40 },
          amountHkd: { type: "number", minimum: 1 },
          usdHkdRate: { type: "number", minimum: 1, maximum: 20 },
          memo: { type: "string", maxLength: 120 }
        },
        required: ["railId", "amountHkd"],
        additionalProperties: false
      },
      execute: async (args) => App.fillForm(args),
    });
    actions.register({
      name: "look_up_settlement",
      description: "Look up an existing simulated settlement by code (e.g. FM-2027A or FM-2027B).",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: { code: { type: "string", minLength: 3, maxLength: 20 } },
        required: ["code"],
        additionalProperties: false
      },
      execute: async ({ code }) => App.lookUp(code),
    });
    actions.register({
      name: "place_settlement",
      description: "Create a simulated FX settlement booking. Irreversible action confirmed by the visitor in a browser dialog.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        properties: {
          railId: { type: "string", enum: RAIL_IDS },
          counterpartyId: { type: "string", minLength: 3, maxLength: 40 },
          amountHkd: { type: "number", minimum: 1 },
          usdHkdRate: { type: "number", minimum: 1, maximum: 20 },
          memo: { type: "string", maxLength: 120 }
        },
        required: ["railId", "counterpartyId", "amountHkd"],
        additionalProperties: false
      },
      execute: async (args) => App.placeSettlement(args),
    });
    actions.register({
      name: "cancel_settlement",
      description: "Cancel a simulated settlement by confirmation code. Irreversible action confirmed by the visitor.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        properties: { code: { type: "string", minLength: 3, maxLength: 20 } },
        required: ["code"],
        additionalProperties: false
      },
      execute: async ({ code }) => App.cancelSettlement(code),
    });
  }
}

export const registerActions = SiteActions.registerActions;
