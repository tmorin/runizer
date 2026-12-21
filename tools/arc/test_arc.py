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


el_ = el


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

    def test_plateau_triggers_plateau(self):
        self.assertIsNone(self.reason("plateau", "plateau", "triggering"))
        self.assertIsNotNone(self.reason("plateau", "plateau", "flow"))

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

    def test_core_serving_a_harness_passes(self):
        rels = self.ok + [{"source": "APP-CMP-01", "type": "serving", "target": "TEC-SSW-01"}]
        self.assertEqual(arc.agnosticism(self.el, rels, set(self.el)), [])

    def test_harness_serving_core_is_rejected(self):
        rels = [{"source": "TEC-SSW-01", "type": "serving", "target": "APP-CMP-01"}]
        self.assertEqual(len(arc.agnosticism(self.el, rels, set(self.el))), 1)

    def test_core_accessing_harness_data_is_rejected(self):
        el = dict(self.el, **{"APP-DOB-01": el_("data object", harness="claude-code")})
        rels = [{"source": "APP-CMP-01", "type": "access", "target": "APP-DOB-01"}]
        self.assertEqual(len(arc.agnosticism(el, rels, set(el))), 1)

    def test_baseline_harness_elements_are_ignored(self):
        el = dict(self.el, **{"TEC-SSW-09": el_("system software", harness="claude-code", state="baseline")})
        rels = [{"source": "TEC-SSW-09", "type": "serving", "target": "APP-CMP-01"}]
        self.assertEqual(arc.agnosticism(el, rels, set(el)), [])

    def test_adapter_is_a_stop_for_agnosticism_but_not_for_the_boundary(self):
        rels = [{"source": "APP-CMP-02", "type": "serving", "target": "APP-CMP-01"}]
        self.assertEqual(arc.agnosticism(self.el, rels, set(self.el)), [])
        self.assertEqual(len(arc.boundary(self.el, rels, set(self.el))), 1)

    def test_typed_flow_and_triggering_follow_direction(self):
        for k in ("flow", "triggering"):
            self.assertEqual(len(arc.agnosticism(self.el, [{"source": "TEC-SSW-01", "type": k, "target": "APP-CMP-01"}],
                                                 set(self.el))), 1)
            self.assertEqual(arc.agnosticism(self.el, [{"source": "APP-CMP-01", "type": k, "target": "TEC-SSW-01"}],
                                             set(self.el)), [])


class Boundary(unittest.TestCase):
    def setUp(self):
        self.el = {
            "APP-GRP-01": el("grouping", boundary="core"),
            "APP-GRP-02": el("grouping", boundary="adapters"),
            "APP-CMP-01": el("application component", arc_role="core"),
            "APP-SRV-02": el("service", arc_role="core", port=True),
            "APP-CMP-02": el("application component", arc_role="adapter", harness="claude-code"),
        }
        self.rels = [{"source": "APP-GRP-01", "type": "aggregation", "target": "APP-CMP-01"},
                     {"source": "APP-GRP-01", "type": "aggregation", "target": "APP-SRV-02"},
                     {"source": "APP-GRP-02", "type": "aggregation", "target": "APP-CMP-02"},
                     {"source": "APP-CMP-02", "type": "realization", "target": "APP-SRV-02"},
                     {"source": "APP-SRV-02", "type": "serving", "target": "APP-CMP-01"}]

    def errors(self, el=None, rels=None):
        el = el or self.el
        return arc.boundary(el, rels if rels is not None else self.rels, set(el))

    def test_port_realization_passes(self):
        self.assertEqual(self.errors(), [])

    def test_adapter_bypassing_the_port_is_rejected(self):
        errors = self.errors(rels=self.rels + [{"source": "APP-CMP-02", "type": "serving", "target": "APP-CMP-01"}])
        self.assertEqual(len(errors), 1)
        self.assertIn("PR-20", errors[0])

    def test_adapter_artifact_realizing_core_is_rejected(self):
        el = dict(self.el, **{"TEC-ART-02": el_("artifact", arc_role="adapter", harness="claude-code")})
        errors = self.errors(el, self.rels + [{"source": "TEC-ART-02", "type": "realization", "target": "APP-CMP-01"}])
        self.assertTrue(any("PR-20" in e for e in errors))

    def test_adapter_realizing_a_core_service_that_is_not_the_port_is_rejected(self):
        el = dict(self.el, **{"APP-SRV-07": el_("service", arc_role="core")})
        rels = self.rels + [{"source": "APP-GRP-01", "type": "aggregation", "target": "APP-SRV-07"},
                            {"source": "APP-CMP-02", "type": "realization", "target": "APP-SRV-07"}]
        self.assertTrue(any("PR-20" in e for e in self.errors(el, rels)))

    def test_role_on_a_service_outside_the_application_layer_is_rejected(self):
        el = dict(self.el, **{"TEC-SRV-01": el_("service", arc_role="core")})
        self.assertIn("arc_role core is not allowed on a service", self.errors(el)[0])

    def test_role_outside_its_grouping_is_rejected(self):
        el = dict(self.el, **{"APP-CMP-03": el_("application component", arc_role="core")})
        self.assertIn("APP-CMP-03: arc_role core but not aggregated", self.errors(el)[0])

    def test_member_without_the_role_is_rejected(self):
        el = dict(self.el, **{"APP-CMP-04": el_("application component")})
        errors = self.errors(el, self.rels + [{"source": "APP-GRP-01", "type": "aggregation", "target": "APP-CMP-04"}])
        self.assertIn("APP-CMP-04: in the core grouping", errors[0])

    def test_role_on_a_disallowed_type_is_rejected(self):
        el = dict(self.el, **{"TEC-SSW-01": el_("system software", arc_role="adapter")})
        self.assertIn("arc_role adapter is not allowed on a system software", self.errors(el)[0])


class SingleWriter(unittest.TestCase):
    EL = {"APP-CMP-01": el("application component"), "APP-CMP-02": el("application component"),
          "APP-DOB-01": el("data object")}

    def errors(self, rels):
        return arc.single_writer(self.EL, rels, set(self.EL))

    def test_one_writer_and_readers_pass(self):
        self.assertEqual(self.errors([
            {"source": "APP-CMP-01", "type": "access", "target": "APP-DOB-01", "access": "write"},
            {"source": "APP-CMP-02", "type": "access", "target": "APP-DOB-01", "access": "read"}]), [])

    def test_two_writers_are_rejected(self):
        errors = self.errors([
            {"source": "APP-CMP-01", "type": "access", "target": "APP-DOB-01", "access": "write"},
            {"source": "APP-CMP-02", "type": "access", "target": "APP-DOB-01", "access": "readwrite"}])
        self.assertIn("written by several components", errors[0])

    def test_untyped_access_is_rejected(self):
        self.assertIn("must declare", self.errors([{"source": "APP-CMP-01", "type": "access", "target": "APP-DOB-01"}])[0])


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
          - {id: APP-CMP-01, type: application component, name: K, arc_role: core, bb: ABB, realizes: [REQ-001]}
        frames: {strategy: [MOT-DRV-01]}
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


class Step3Checks(unittest.TestCase):
    write = Registers.write
    run_check = Registers.run_check
    MODEL = Registers.MODEL
    PRINCIPLES = Registers.PRINCIPLES
    REQS = "| REQ-001 | R | PR-01 |\n| REQ-002 | R2 | PR-01 |\n"

    def check_with(self, extra_elements="", extra_top="", reqs=None):
        model = self.MODEL.replace("        frames:", textwrap.indent(textwrap.dedent(extra_elements), "          ")
                                   + "        frames:") + textwrap.dedent(extra_top)
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "adr").mkdir()
            (Path(d) / "adr" / "0002-decision.md").write_text("# ADR-0002\n", encoding="utf-8")
            (Path(d) / "arc").mkdir()
            self.write(Path(d) / "arc", model, self.PRINCIPLES, reqs or self.REQS)
            return self.run_check(Path(d) / "arc")

    def test_unrealized_requirement_is_an_error(self):
        code, out = self.check_with()
        self.assertEqual(code, 1)
        self.assertIn("REQ-002: requirement realized by no target core, adapter or test element", out)

    def test_ruled_out_requirement_passes(self):
        code, out = self.check_with(extra_top='ruled_out: {REQ-002: "ADR-0002: no longer needed"}\n')
        self.assertEqual(code, 0, out)

    def test_baseline_element_does_not_carry_a_requirement(self):
        code, out = self.check_with(
            "- {id: APP-CMP-02, type: application component, name: B, state: baseline, eliminated: x, realizes: [REQ-002]}\n")
        self.assertIn("REQ-002: requirement realized by no target core, adapter or test element", out)

    def test_gap_and_bb_keys(self):
        code, out = self.check_with(
            "- {id: APP-CMP-03, type: application component, name: B, state: baseline, realizes: [REQ-002]}\n"
            "- {id: APP-CMP-04, type: application component, name: T, realizes: [REQ-002]}\n")
        self.assertIn("APP-CMP-03: baseline-only element without replaced_by or eliminated", out)
        self.assertIn("APP-CMP-04: target element without bb", out)

    def test_ruled_out_reason_must_cite_an_existing_adr(self):
        code, out = self.check_with(extra_top='ruled_out: {REQ-002: "ADR-0099: unknown"}\n')
        self.assertIn("REQ-002: ruled_out reason cites no existing ADR", out)
        code, out = self.check_with(extra_top='ruled_out: {REQ-002: "design plan 6a: excluded"}\n')
        self.assertEqual(code, 0, out)

    def test_ruled_out_yet_realized_is_an_error(self):
        code, out = self.check_with("- {id: APP-CMP-06, type: application component, name: X, arc_role: core, bb: ABB, "
                                    "realizes: [REQ-002]}\n", extra_top='ruled_out: {REQ-002: "ADR-0002: x"}\n')
        self.assertIn("REQ-002: ruled out yet realized by a target element", out)

    def test_eliminated_and_replaced_by_are_checked(self):
        code, out = self.check_with(
            "- {id: APP-CMP-07, type: application component, name: B, state: baseline, eliminated: \"no reason\"}\n"
            "- {id: APP-CMP-08, type: application component, name: C, state: baseline, replaced_by: APP-CMP-07}\n"
            "- {id: APP-CMP-09, type: application component, name: D, state: baseline, replaced_by: STR-CAP-01}\n",
            extra_top='ruled_out: {REQ-002: "ADR-0002: x"}\n')
        self.assertIn("APP-CMP-07: eliminated reason cites no existing ADR", out)
        self.assertIn("APP-CMP-08: replaced_by must name a non-baseline element of the same layer", out)
        self.assertIn("APP-CMP-09: replaced_by must name a non-baseline element of the same layer", out)

    def test_requirement_carried_only_by_a_process_is_an_error(self):
        code, out = self.check_with("- {id: BUS-PRC-01, type: process, name: P, bb: ABB, realizes: [REQ-002]}\n")
        self.assertIn("REQ-002: requirement realized by no target core, adapter or test element", out)

    def test_harness_values_and_roles(self):
        code, out = self.check_with(
            "- {id: TEC-SSW-01, type: system software, name: H, bb: SBB, harness: unknown-tool}\n"
            "- {id: APP-CMP-06, type: application component, name: X, arc_role: core, harness: claude-code, bb: ABB, "
            "realizes: [REQ-002]}\n", extra_top="harnesses: [claude-code]\n")
        self.assertIn("TEC-SSW-01: harness 'unknown-tool' not declared", out)
        self.assertIn("APP-CMP-06: a harness-specific element cannot have arc_role core", out)

    def test_frames_entries_must_be_drivers(self):
        model = self.MODEL.replace("frames: {strategy: [MOT-DRV-01]}", "frames: {strategy: [MOT-DRV-01, MOT-GOL-01]}")
        with tempfile.TemporaryDirectory() as d:
            self.write(Path(d), model, self.PRINCIPLES, "| REQ-001 | R | PR-01 |\n")
            code, out = self.run_check(d)
        self.assertIn("frames names MOT-GOL-01, which is not a driver", out)

    def test_core_component_must_realize_a_requirement(self):
        code, out = self.check_with("- {id: APP-CMP-05, type: application component, name: E, arc_role: core, bb: SBB}\n",
                                    extra_top='ruled_out: {REQ-002: "x"}\n')
        self.assertIn("APP-CMP-05: core component realizing no requirement", out)

    def test_unframed_concern_is_an_error(self):
        model = self.MODEL.replace("frames: {strategy: [MOT-DRV-01]}", "frames: {strategy: []}")
        with tempfile.TemporaryDirectory() as d:
            self.write(Path(d), model, self.PRINCIPLES, "| REQ-001 | R | PR-01 |\n")
            code, out = self.run_check(d)
        self.assertIn("MOT-DRV-01: concern framed by no view (check no.2)", out)

    def test_frames_must_name_known_views_and_drivers(self):
        model = self.MODEL.replace("frames: {strategy: [MOT-DRV-01]}", "frames: {nope: [MOT-DRV-99]}")
        with tempfile.TemporaryDirectory() as d:
            self.write(Path(d), model, self.PRINCIPLES, "| REQ-001 | R | PR-01 |\n")
            code, out = self.run_check(d)
        self.assertIn("frames names an unknown view: nope", out)
        self.assertIn("names a missing driver MOT-DRV-99", out)

    def test_gap_matrix_and_traceability_pages(self):
        el = {"APP-CMP-01": {"type": "application component", "name": "Old", "state": "baseline", "replaced_by": "APP-CMP-02"},
              "APP-CMP-02": {"type": "application component", "name": "New", "state": "target", "arc_role": "core"},
              "REQ-001": {"type": "requirement", "name": "R"}}
        gaps = arc.render_gaps(el)
        self.assertIn("| APP-CMP-01 Old | application component | replaced | APP-CMP-02 |", gaps)
        self.assertIn("New in the target (1): APP-CMP-02 New", gaps)
        trace = arc.render_trace(el, [{"source": "APP-CMP-02", "type": "realization", "target": "REQ-001"}])
        self.assertIn("1 of 1 requirements", trace)

    def test_migration_rules(self):
        model = self.MODEL.replace("frames: {strategy: [MOT-DRV-01]}", """  - {id: IMP-WPK-01, type: work package, name: W}
          - {id: IMP-DLV-01, type: deliverable, name: D}
          - {id: IMP-PLT-01, type: plateau, name: P}
        frames: {strategy: [MOT-DRV-01]}""")
        with tempfile.TemporaryDirectory() as d:
            self.write(Path(d), model, self.PRINCIPLES, "| REQ-001 | R | PR-01 |\n")
            _, out = self.run_check(Path(d))
        self.assertIn("IMP-WPK-01: work package realizing no deliverable", out)
        self.assertIn("IMP-DLV-01: deliverable realized by no work package", out)
        self.assertIn("IMP-DLV-01: deliverable realizing nothing and informing no event", out)
        linked = model.rstrip() + """
          - {source: IMP-WPK-01, type: realization, target: IMP-DLV-01}
          - {source: IMP-DLV-01, type: realization, target: IMP-PLT-01}
        """
        with tempfile.TemporaryDirectory() as d:
            self.write(Path(d), linked, self.PRINCIPLES, "| REQ-001 | R | PR-01 |\n")
            _, out = self.run_check(Path(d))
        self.assertNotIn("(migration)", out)

    def test_migration_view(self):
        view = next(v for v in arc.VIEWS if v["slug"] == "migration")
        el = {"IMP-PLT-01": {"type": "plateau", "name": "P1"}, "IMP-WPK-01": {"type": "work package", "name": "W1"},
              "APP-CMP-01": {"type": "application component", "name": "K"}}
        page = arc.render(view, el, [{"source": "IMP-WPK-01", "type": "realization", "target": "IMP-PLT-01"}])
        self.assertIn("IMP_WPK_01 -.->|realizes| IMP_PLT_01", page)
        self.assertNotIn("APP_CMP_01", page)

    def test_concerns_page(self):
        el = {"MOT-STK-01": {"type": "stakeholder", "name": "S"}, "MOT-DRV-01": {"type": "driver", "name": "D"}}
        arc.elements_meta["frames"] = {"strategy": ["MOT-DRV-01"]}
        page = arc.render_concerns(el, [{"source": "MOT-STK-01", "type": "association", "target": "MOT-DRV-01"}])
        self.assertIn("| MOT-STK-01 S | MOT-DRV-01 D |", page)


if __name__ == "__main__":
    unittest.main()
