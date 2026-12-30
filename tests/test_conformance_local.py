import json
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


if __name__ == "__main__":
    unittest.main()
