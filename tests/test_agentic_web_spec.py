from __future__ import annotations
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class TestAgenticWebSpec(unittest.TestCase):
    def test_nojekyll_exists_for_well_known(self) -> None:
        self.assertTrue((ROOT / ".nojekyll").is_file())

    def test_manifest_profile_03_valid_rfc6454_origin(self) -> None:
        m = json.loads((ROOT / "agent-manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(m["spec_version"], "0.3")
        self.assertEqual(m["origin"], "https://jackycheng-dreamer.github.io")
        self.assertTrue(len(m["networks"]) >= 1)
        net = m["networks"][0]
        self.assertEqual(net["execution_mode"], "client_side_browser")
        self.assertIn("name", net)
        net_path = (ROOT / net["definition_url"].lstrip("./")).resolve()
        self.assertTrue(net_path.is_file())

    def test_well_known_and_fallback_agent_json_match(self) -> None:
        a1 = json.loads((ROOT / ".well-known" / "agent.json").read_text(encoding="utf-8"))
        a2 = json.loads((ROOT / "agent.json").read_text(encoding="utf-8"))
        self.assertEqual(a1, a2)
        self.assertEqual(a1["origin"], "https://jackycheng-dreamer.github.io")
        self.assertEqual(a1["auth"], "none")

    def test_network_front_man_and_agents_integrity(self) -> None:
        net = json.loads((ROOT / "networks" / "hk_finmesh.network.json").read_text(encoding="utf-8"))
        agent_names = {a["name"] for a in net["agents"]}
        self.assertIn(net["front_man"], agent_names)
        fm = [a for a in net["agents"] if a["name"] == net["front_man"]][0]
        for tool in fm["tools"]:
            self.assertIn(tool, agent_names)

    def test_index_html_has_no_innerhtml_xss_and_links_manifest(self) -> None:
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('rel="agent-manifest"', html)
        self.assertNotIn(".innerHTML", html)
        self.assertIn("<code>agent-manifest.json</code>", html)
        self.assertIn("byokKey", html)

    def test_runtime_js_hardened_and_loads_network(self) -> None:
        js = (ROOT / "runtime" / "agentic_runtime.js").read_text(encoding="utf-8")
        self.assertIn("FNV1A_32_NONCRYPTO_FALLBACK", js)
        self.assertIn("loadNetworkDefinition", js)
        self.assertIn("callByokGemini", js)
        self.assertIn("hkma_lers_band_breach", js)
        self.assertNotIn("sk-", js)

    def test_peer_policy_requires_consent(self) -> None:
        m = json.loads((ROOT / "agent-manifest.json").read_text(encoding="utf-8"))
        self.assertTrue(m["peer_policy"]["consent_required"])

    def test_full_apache_license_present(self) -> None:
        lic = (ROOT / "LICENSE").read_text(encoding="utf-8")
        self.assertIn("Apache License", lic)
        self.assertGreater(len(lic), 10000)


if __name__ == "__main__":
    unittest.main()
