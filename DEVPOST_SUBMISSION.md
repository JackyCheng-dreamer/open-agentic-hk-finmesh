# Open Agentic HK FinMesh — Devpost Submission

- **Challenge:** Cognizant Open Agentic Web Challenge ($10,000 USD)
- **Live Portal (Primary):** https://jackycheng-dreamer.github.io/open-agentic-hk-finmesh/
- **Linked Partner Node:** https://jackycheng-dreamer.github.io/open-agentic-hk-regguard/
- **Hosting Note:** Currently deployed as two separate path-isolated GitHub Pages repositories sharing the `jackycheng-dreamer.github.io` origin. For strict §6 second-origin hosting, deploy `open-agentic-hk-regguard` to a second HTTPS origin (e.g., Cloudflare Pages `*.pages.dev` or Netlify `*.netlify.app`) and update `allowed_peers` + `link_labels`.
- **Source Repos:**
  - `https://github.com/JackyCheng-dreamer/open-agentic-hk-finmesh`
  - `https://github.com/JackyCheng-dreamer/open-agentic-hk-regguard`
- **Runtime:** Official `cognizant-ai-labs/agentic-web` `skills/agentify-website/runtime/` (MVP Profile 0.3) compiled with `build_network.mjs` (`0` errors, `0` warnings)
- **Stage-1 Conformance (`--scripted-only`):**
  - `FinMesh`: **`27/28` PASS** (`0` FAIL; `P2` real-model check skipped until Otari BYOK key run)
  - `RegGuard`: **`26/28` PASS** (`0` FAIL; `P2` skipped, `P4` N/A read-only)
- **Architecture:**
  - Primary node (`hk_finmesh`): `2` agents (`finmesh_assistant`, `finmesh_settlements`), `8` registered website actions (`2` irreversible actions gated by browser confirmation dialogs: `place_settlement`, `cancel_settlement`), HKMA `7.75–7.85` LERS FX band validation.
  - Partner node (`hk_regguard`): `1` agent (`regguard_assistant`), `4` read-only website actions, read-only Action Bridge (`bridge/action-bridge.html`) queried after explicit visitor consent.
- **Demo Notice:** Simulated FX settlements stored client-side in browser memory. Zero real funds move.
- **License:** Apache-2.0
