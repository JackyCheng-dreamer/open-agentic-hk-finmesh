import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class TestFinMeshBundle(unittest.TestCase):
    def test_required_files_and_valid_json(self):
        required = [
            "index.html",
            "site.js",
            "site-actions.js",
            "agent-manifest.json",
            "agent-mcp.json",
            "links.json",
            "hk_finmesh.network.json",
            ".well-known/nsdeploy.json",
            ".well-known/nsdeploy-agent.json",
            "bridge/action-bridge.html",
            "bridge/agent-manifest.json",
            "bridge/bridge-actions.js",
            "runtime/index.js",
        ]
        for rel in required:
            p = ROOT / rel
            self.assertTrue(p.exists(), f"Missing {rel}")
            if rel.endswith(".json"):
                json.loads(p.read_text(encoding="utf-8"))

    def test_manifest_partner_policy_and_irreversible_actions(self):
        manifest = json.loads((ROOT / "agent-manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["networks"][0]["name"], "hk_finmesh")
        self.assertEqual(manifest["linking"]["imports"], [])
        self.assertIn("https://jackycheng-dreamer.github.io", manifest["allowed_peers"])
        self.assertIn("place_settlement", manifest["actions"]["agentTools"])
        self.assertIn("cancel_settlement", manifest["actions"]["agentTools"])
        sa = (ROOT / "site-actions.js").read_text(encoding="utf-8")
        self.assertEqual(sa.count('effect: "irreversible"'), 2)

    def test_network_links_regguard_partner(self):
        net = json.loads((ROOT / "hk_finmesh.network.json").read_text(encoding="utf-8"))
        partner_url = "https://jackycheng-dreamer.github.io/open-agentic-hk-regguard/hk_regguard"
        self.assertIn(partner_url, net.get("link_labels", {}))
        self.assertIn(partner_url, net["tools"][0]["tools"])

    @unittest.skipUnless(shutil.which("node"), "node not installed")
    def test_finmesh_js_behavioral_contracts(self):
        script = (
            "import assert from 'node:assert/strict';"
            "import { FinMeshData } from './js/finmesh-data.js';"
            "import { App } from './js/app.js';"
            "assert.equal(FinMeshData.quote({ railId: 'FPS_HKD', amountHkd: true }).ok, false);"
            "assert.equal(FinMeshData.quote({ railId: 'FPS_HKD', amountHkd: 1000, usdHkdRate: true }).ok, false);"
            "assert.equal(FinMeshData.quote({ railId: 'FPS_HKD', amountHkd: 0 }).ok, false);"
            "const qOk = FinMeshData.quote({ railId: 'FPS_HKD', amountHkd: 25000, usdHkdRate: 7.80 });"
            "assert.equal(qOk.ok, true);"
            "assert.equal(qOk.stepUpRequired, false);"
            "const qOob = FinMeshData.quote({ railId: 'FPS_HKD', amountHkd: 25000, usdHkdRate: 15.0 });"
            "assert.equal(qOob.lersBandStatus, 'OUTSIDE_BAND_REVIEW_REQUIRED');"
            "assert.equal(qOob.stepUpRequired, true);"
            "assert.equal(App.fillForm({ railId: 'FPS_HKD', amountHkd: 0 }).ok, false);"
            "assert.equal(App.placeSettlement({ railId: 'FPS_HKD', counterpartyId: 'OFF-UNV-909', amountHkd: 5000 }).ok, false);"
            "const stepUp = App.placeSettlement({ railId: 'FPS_HKD', counterpartyId: 'HK-LEI-001', amountHkd: 150000, usdHkdRate: 7.80 });"
            "assert.equal(stepUp.ok, true);"
            "assert.equal(stepUp.settlement.status, 'PENDING_STEP_UP_REVIEW');"
            "const normal = App.placeSettlement({ railId: 'FPS_HKD', counterpartyId: 'HK-LEI-001', amountHkd: 5000, usdHkdRate: 7.80 });"
            "assert.equal(normal.ok, true);"
            "assert.equal(normal.settlement.status, 'BOOKED');"
        )
        proc = subprocess.run(["node", "--input-type=module", "-e", script], cwd=ROOT, capture_output=True, text=True, check=False)
        self.assertEqual(proc.returncode, 0, f"stderr: {proc.stderr}")


if __name__ == "__main__":
    unittest.main()
