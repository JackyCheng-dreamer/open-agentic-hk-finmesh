# Open Agentic HK FinMesh

Browser-native, zero-backend multi-agent network built for the **Cognizant Open Agentic Web Challenge** (`Profile 0.3` + `RFC 8615`), applying interoperable agent discovery and client-side orchestration to **Hong Kong `HKD`/FPS ↔ regulated stablecoin (`USDC`/`PYUSD`/`e-HKD`) treasury governance**.

- **Live Demo (GitHub Pages):** https://jackycheng-dreamer.github.io/open-agentic-hk-finmesh/
- **Agent Manifest:** `./agent-manifest.json`
- **RFC 8615 Discovery:** `./.well-known/agent.json` (served cleanly via `.nojekyll`)
- **Declarative Agent Network:** `./networks/hk_finmesh.network.json`
- **Submission Guide:** `./DEVPOST_SUBMISSION.md`

## Tests
```bash
python3 -m unittest discover -s tests -p "test_*.py" -v
```
