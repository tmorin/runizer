"""Unit tests of tools/arc/arc.py. Run: python3 -m unittest discover -s tools/arc"""
import contextlib
import io
import tempfile
import textwrap
import unittest
from pathlib import Path

import arc


def el(type_, **kw):
    return dict({"type": type_}, **kw)


class Legality(unittest.TestCase):
    def reason(self, s, t, rtype):
        return arc.legality(el(s), el(t), rtype)[0]

    def test_realization_towards_motivation(self):
        self.assertIsNone(self.reason("outcome", "goal", "realization"))
        self.assertIsNone(self.reason("principle", "goal", "realization"))
        self.assertIsNone(self.reason("requirement", "principle", "realization"))
        self.assertIsNone(self.reason("capability", "outcome", "realization"))
        self.assertIsNotNone(self.reason("goal", "outcome", "realization"))
        self.assertIsNotNone(self.reason("principle", "requirement", "realization"))
        self.assertIsNotNone(self.reason("capability", "stakeholder", "realization"))

    def test_motivation_source_only_towards_motivation(self):
        self.assertIsNotNone(self.reason("goal", "capability", "serving"))

    def test_influence_targets_motivation(self):
        self.assertIsNone(self.reason("assessment", "goal", "influence"))
        self.assertIsNotNone(self.reason("goal", "capability", "influence"))

    def test_assignment(self):
        self.assertIsNone(self.reason("business actor", "role", "assignment"))
        self.assertIsNone(self.reason("resource", "capability", "assignment"))
        self.assertIsNotNone(self.reason("data object", "process", "assignment"))

    def test_access_targets_passive(self):
        self.assertIsNone(self.reason("process", "data object", "access"))
        self.assertIsNotNone(self.reason("process", "service", "access"))

    def test_specialization_same_type(self):
        self.assertIsNotNone(self.reason("process", "function", "specialization"))


class Agnosticism(unittest.TestCase):
    def setUp(self):
        self.el = {
            "APP-CMP-01": el("application component", arc_role="core"),
            "APP-SRV-01": el("service"),
            "APP-CMP-02": el("application component", arc_role="adapter", harness="claude-code"),
            "TEC-SSW-01": el("system software", harness="claude-code"),
            "TEC-SRV-01": el("service"),
        }
        self.ok = [{"source": "APP-SRV-01", "target": "APP-CMP-01"},
                   {"source": "APP-CMP-02", "target": "APP-SRV-01"},
                   {"source": "TEC-SSW-01", "target": "APP-CMP-02"}]

    def test_port_and_adapter_pass(self):
        self.assertEqual(arc.agnosticism(self.el, self.ok, set(self.el)), [])

    def test_bypass_is_rejected(self):
        bad = self.ok + [{"source": "TEC-SSW-01", "target": "TEC-SRV-01"},
                         {"source": "TEC-SRV-01", "target": "APP-CMP-01"}]
        errors = arc.agnosticism(self.el, bad, set(self.el))
        self.assertEqual(len(errors), 1)
        self.assertIn("TEC-SSW-01 - TEC-SRV-01 - APP-CMP-01", errors[0])

    def test_adapter_carrying_harness_serving_core_passes(self):
        rels = [{"source": "APP-CMP-02", "target": "APP-CMP-01"}]
        self.assertEqual(arc.agnosticism(self.el, rels, set(self.el)), [])


class Registers(unittest.TestCase):
    def write(self, d, model, principles="", requirements=""):
        (d / "model.yaml").write_text(textwrap.dedent(model), encoding="utf-8")
        (d / "principles.md").write_text(textwrap.dedent(principles), encoding="utf-8")
        (d / "requirements.md").write_text(textwrap.dedent(requirements), encoding="utf-8")

    def run_check(self, d, strict=False):
        with contextlib.redirect_stdout(io.StringIO()) as out:
            code = arc.check(strict, d)
        return code, out.getvalue()

    MODEL = """
        elements:
          - {id: MOT-STK-01, type: stakeholder, name: S}
          - {id: MOT-DRV-01, type: driver, name: D}
          - {id: MOT-GOL-01, type: goal, name: G}
          - {id: MOT-OUT-01, type: outcome, name: O}
          - {id: STR-CAP-01, type: capability, name: C}
        relations:
          - {source: MOT-STK-01, type: association, target: MOT-DRV-01}
          - {source: MOT-DRV-01, type: influence, target: MOT-GOL-01}
          - {source: MOT-OUT-01, type: realization, target: MOT-GOL-01}
          - {source: STR-CAP-01, type: realization, target: MOT-OUT-01}
          - {source: PR-01, type: realization, target: MOT-GOL-01}
        """
    PRINCIPLES = "| Id | Name |\n|---|---|\n| PR-01 | P |\n"

    def test_clean_model_passes_strict(self):
        with tempfile.TemporaryDirectory() as d:
            self.write(Path(d), self.MODEL, self.PRINCIPLES, "| REQ-001 | R | PR-01 |\n")
            self.assertEqual(self.run_check(d, strict=True)[0], 0)

    def test_duplicate_requirement_is_an_error(self):
        with tempfile.TemporaryDirectory() as d:
            self.write(Path(d), self.MODEL, self.PRINCIPLES, "| REQ-001 | R | PR-01 |\n| REQ-001 | R2 | PR-01 |\n")
            code, out = self.run_check(d)
            self.assertEqual(code, 1)
            self.assertIn("duplicate id: REQ-001", out)

    def test_malformed_requirement_id_is_an_error(self):
        with tempfile.TemporaryDirectory() as d:
            self.write(Path(d), self.MODEL, self.PRINCIPLES, "| REQ-01 | R | PR-01 |\n")
            code, out = self.run_check(d)
            self.assertEqual(code, 1)
            self.assertIn("malformed requirement id", out)

    def test_requirement_linked_to_a_goal(self):
        with tempfile.TemporaryDirectory() as d:
            self.write(Path(d), self.MODEL, self.PRINCIPLES, "| REQ-001 | R | MOT-GOL-01 |\n")
            self.assertEqual(self.run_check(d, strict=True)[0], 0)

    def test_unlinked_requirement_warns(self):
        with tempfile.TemporaryDirectory() as d:
            self.write(Path(d), self.MODEL, self.PRINCIPLES, "| REQ-001 | R | — |\n")
            self.assertEqual(self.run_check(d)[0], 0)
            self.assertEqual(self.run_check(d, strict=True)[0], 1)


if __name__ == "__main__":
    unittest.main()
