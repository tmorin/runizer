package main

import (
	"encoding/json"
	"os"
	"testing"
)

func wf(t *testing.T, name string) Workflow {
	var w Workflow
	b, err := os.ReadFile("../../shared/workflows/" + name)
	if err != nil || json.Unmarshal(b, &w) != nil {
		t.Fatal(err)
	}
	return w
}

// play feeds decide with lines made in memory: launches "end" at once with the verdict given by verdictOf.
func play(s *State, verdictOf func(Key) string, answer string) (kinds []string, code int) {
	put := func(kind, id string, d map[string]any) {
		l := Line{N: s.N + 1, Kind: kind, Data: d}
		if id != "" {
			l.Launch = &id
		}
		Apply(s, l)
		kinds = append(kinds, kind)
	}
	for i := 0; i < 1000; i++ {
		for _, a := range Decide(s) {
			switch a.Do {
			case "launch":
				put("launch-started", "x", keyData(a.Key))
				d := keyData(a.Key)
				if v := verdictOf(a.Key); v == "" {
					put("launch-failed", "x", d)
				} else {
					d["verdict"] = v
					put("launch-done", "x", d)
				}
			case "append":
				put(a.Kind, "", a.Data)
			case "exit":
				if a.Code == 10 && answer != "" {
					put("answer-received", "", map[string]any{"step": s.WF.Steps[s.Pos].ID, "value": answer})
					answer = ""
					continue
				}
				return kinds, a.Code
			}
		}
	}
	return kinds, -1
}

func started(t *testing.T, name string) *State {
	s := NewState()
	Apply(s, Line{N: 1, Kind: "run-started", Data: map[string]any{"workflow": wf(t, name)}})
	return s
}

func pass(Key) string { return "pass" }

func TestStraightToTheEnd(t *testing.T) {
	s := started(t, "v1.json")
	_, code := play(s, pass, "yes")
	if code != 0 || s.EndState != "done" || s.Pos != 5 {
		t.Fatal(code, s.EndState, s.Pos)
	}
}

func TestQuestionWaits(t *testing.T) {
	s := started(t, "v1.json")
	if _, code := play(s, pass, ""); code != 10 || s.WF.Steps[s.Pos].ID != "ask" {
		t.Fatal(code)
	}
	if a := Decide(s); len(a) != 1 || a[0].Code != 10 {
		t.Fatal("deciding again must change nothing", a)
	}
}

func TestLoopStopsAfterThreeRounds(t *testing.T) {
	s := started(t, "v1.json")
	_, code := play(s, func(k Key) string {
		if k.Role == "check" {
			return "fail"
		}
		return "pass"
	}, "yes")
	if code != 20 || s.EndState != "blocked" || s.Reason != "rounds" || len(s.Verdict) != 7 {
		t.Fatal(code, s.EndState, s.Reason, len(s.Verdict))
	}
}

func TestAnswerNoGivesUp(t *testing.T) {
	s := started(t, "v1.json")
	if _, code := play(s, pass, "no"); code != 20 || s.EndState != "given-up" || s.Reason != "answer" {
		t.Fatal(code, s.EndState, s.Reason)
	}
}

func TestThreeFailuresBlock(t *testing.T) {
	s := started(t, "v1.json")
	if _, code := play(s, func(Key) string { return "" }, "yes"); code != 20 || s.Reason != "launch" || s.Fails[Key{"prepare", "prepare", 0, 0}] != 3 {
		t.Fatal(code, s.Reason)
	}
}

func TestParallelKeepsTheLimit(t *testing.T) {
	s := started(t, "v1.json")
	s.Pos = 3
	acts := Decide(s)
	if len(acts) != 2 || acts[0].Key.Slot != 0 || acts[1].Key.Slot != 1 {
		t.Fatal(acts)
	}
	s.Open["a"], s.Open["b"] = acts[0].Key, acts[1].Key
	if a := Decide(s); len(a) != 1 || a[0].Do != "wait" {
		t.Fatal(a)
	}
	delete(s.Open, "a")
	s.Verdict[acts[0].Key] = "pass"
	if a := Decide(s); len(a) != 1 || a[0].Do != "launch" || a[0].Key.Slot != 2 {
		t.Fatal(a)
	}
}

func TestChangeRule(t *testing.T) {
	s := started(t, "v1.json")
	play(s, pass, "")
	if ok, step := ChangeAllowed(s, wf(t, "v3.json")); ok || step != "prepare" {
		t.Fatal("v3 changes a step already done", ok, step)
	}
	if ok, _ := ChangeAllowed(s, wf(t, "v2.json")); !ok {
		t.Fatal("v2 changes only steps not started")
	}
}
