# Open Agentic HK FinMesh

Official **Cognizant Open Agentic Web (MVP Profile 0.3)** multi-agent Hong Kong FX & settlement portal, linked via Action Bridge to partner site [HK RegGuard](https://jackycheng-dreamer.github.io/open-agentic-hk-regguard/).

> **Hosting Note:** Currently deployed as two separate path-isolated GitHub Pages repositories sharing the `jackycheng-dreamer.github.io` origin; deploy `open-agentic-hk-regguard` to a second HTTPS origin (e.g., Cloudflare Pages / Netlify) and update `allowed_peers` for strict §6 second-origin hosting.

## Quick Start Tests
```bash
PYTHONDONTWRITEBYTECODE=1 python3 -B -m unittest discover -s tests -v
```

- **Live Portal:** https://jackycheng-dreamer.github.io/open-agentic-hk-finmesh/
- **Partner Registry:** https://jackycheng-dreamer.github.io/open-agentic-hk-regguard/
- **Stage-1 Conformance (`--scripted-only`):** `PASS` (`27/28` checks, `0` fail; `P2` real-model skipped until Otari key run)
- **License:** Apache-2.0
