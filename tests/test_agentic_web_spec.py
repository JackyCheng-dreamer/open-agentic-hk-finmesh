from __future__ import annotations
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class TestAgenticWebSpec(unittest.TestCase):
    def test_nojekyll_exists_for_well_known(self) -> None:
        self.assertTrue((ROOT / ".nojekyll").is_file())

    def test_manifest_profile_03_valid(self) -> None:
        m = json.loads((ROOT / "agent-manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(m["spec_version"], "0.3")
        self.assertEqual(m["profile"], "worldwide-agentic-web-mvp-0.3")
        self.assertTrue(len(m["networks"]) >= 1)
        net = m["networks"][0]
        self.assertEqual(net["execution_mode"], "client_side_browser")
        self.assertTrue(net["byok_supported"])
        net_path = (ROOT / net["definition_url"].lstrip("./")).resolve()
        self.assertTrue(net_path.is_file())

    def test_well_known_and_fallback_agent_json_match(self) -> None:
        a1 = json.loads((ROOT / ".well-known" / "agent.json").read_text(encoding="utf-8"))
        a2 = json.loads((ROOT / "agent.json").read_text(encoding="utf-8"))
        self.assertEqual(a1, a2)
        self.assertEqual(a1["auth"], "none")
        self.assertTrue(len(a1["intents"]) >= 1)

    def test_network_front_man_and_agents_integrity(self) -> None:
        net = json.loads((ROOT / "networks" / "hk_finmesh.network.json").read_text(encoding="utf-8"))
        agent_names = {a["name"] for a in net["agents"]}
        self.assertIn(net["front_man"], agent_names)
        fm = [a for a in net["agents"] if a["name"] == net["front_man"]][0]
        for tool in fm["tools"]:
            self.assertIn(tool, agent_names)

    def test_index_html_references_manifest_and_runtime(self) -> None:
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn("agent-manifest.json", html)
        self.assertIn("runtime/agentic_runtime.js", html)
        self.assertIn(".well-known/agent.json", html)

    def test_runtime_js_no_hardcoded_secrets(self) -> None:
        js = (ROOT / "runtime" / "agentic_runtime.js").read_text(encoding="utf-8")
        self.assertIn("7.75", js)
        self.assertIn("7.85", js)
        self.assertIn("SHA-256", js)
        self.assertNotIn("sk-", js)

    def test_peer_links_require_consent(self) -> None:
        m = json.loads((ROOT / "agent-manifest.json").read_text(encoding="utf-8"))
        for peer in m.get("peer_links", []):
            self.assertTrue(peer["consent_required"])

    def test_apache_license_present(self) -> None:
        self.assertIn("Apache License", (ROOT / "LICENSE").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
