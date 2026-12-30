import { FinMeshData } from "../js/finmesh-data.js";

class BridgeActions {
  static CALLERS = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "get_finmesh_state",
      description: "Public read of HK FinMesh rails, fees, and compliance thresholds.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: async () => ({ ok: true, rails: FinMeshData.RAILS, policies: FinMeshData.POLICIES }),
    });
    actions.register({
      name: "quote_settlement",
      description: "Public read quote for HKD/stablecoin settlement fees and LERS band status.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        properties: {
          railId: { type: "string", enum: FinMeshData.RAILS.map(r => r.id) },
          amountHkd: { type: "number", minimum: 1 },
          usdHkdRate: { type: "number", minimum: 1, maximum: 20 }
        },
        required: ["railId", "amountHkd"],
        additionalProperties: false
      },
      execute: async (args) => FinMeshData.quote(args),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
