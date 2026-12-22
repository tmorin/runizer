package main

import (
	"encoding/json"
	"reflect"
)

// The pure part: the state, how a journal line changes it (Apply), and what to do next (Decide).
// Nothing here touches a file, a clock or a process.

type Step struct {
	ID        string   `json:"id"`
	Kind      string   `json:"kind"`
	Role      string   `json:"role,omitempty"`
	Author    string   `json:"author,omitempty"`
	Checker   string   `json:"checker,omitempty"`
	MaxRounds int      `json:"max_rounds,omitempty"`
	Question  string   `json:"question,omitempty"`
	Options   []string `json:"options,omitempty"`
	Count     int      `json:"count,omitempty"`
	Limit     int      `json:"limit,omitempty"`
}

type Workflow struct {
	Version int    `json:"version"`
	Steps   []Step `json:"steps"`
}

type Key struct {
	Step, Role  string
	Round, Slot int
}

type Line struct {
	V      int            `json:"v"`
	N      int            `json:"n"`
	T      string         `json:"t"`
	Kind   string         `json:"kind"`
	Wave   string         `json:"wave"`
	Run    string         `json:"run"`
	Task   *string        `json:"task"`
	Launch *string        `json:"launch"`
	Repo   string         `json:"repo"`
	Data   map[string]any `json:"data"`
}

type State struct {
	N        int
	Started  bool
	WF       Workflow
	Pos      int // index of the first step not done
	Touched  map[string]bool
	Verdict  map[Key]string
	Fails    map[Key]int
	Open     map[string]Key // launches started and not ended, by id
	Asked    map[string]bool
	Answers  map[string]string
	Ended    bool
	EndState string
	Reason   string
}

func NewState() *State {
	return &State{Touched: map[string]bool{}, Verdict: map[Key]string{}, Fails: map[Key]int{}, Open: map[string]Key{},
		Asked: map[string]bool{}, Answers: map[string]string{}}
}

func num(v any) int {
	switch x := v.(type) {
	case float64:
		return int(x)
	case int:
		return x
	}
	return 0
}

func str(v any) string { s, _ := v.(string); return s }

func keyOf(d map[string]any) Key {
	return Key{str(d["step"]), str(d["role"]), num(d["round"]), num(d["slot"])}
}

func keyData(k Key) map[string]any {
	return map[string]any{"step": k.Step, "role": k.Role, "round": k.Round, "slot": k.Slot}
}

func wfOf(v any) Workflow {
	if w, ok := v.(Workflow); ok {
		return w
	}
	var w Workflow
	b, _ := json.Marshal(v)
	json.Unmarshal(b, &w)
	return w
}

func Apply(s *State, l Line) {
	s.N = l.N
	d := l.Data
	step := str(d["step"])
	if step != "" {
		s.Touched[step] = true
	}
	id := ""
	if l.Launch != nil {
		id = *l.Launch
	}
	switch l.Kind {
	case "run-started":
		s.Started, s.WF = true, wfOf(d["workflow"])
	case "workflow-changed":
		s.WF = wfOf(d["workflow"])
	case "launch-started":
		s.Open[id] = keyOf(d)
	case "launch-done":
		delete(s.Open, id)
		s.Verdict[keyOf(d)] = str(d["verdict"])
	case "launch-failed":
		delete(s.Open, id)
		s.Fails[keyOf(d)]++
	case "launch-lost":
		delete(s.Open, id)
	case "question-asked":
		s.Asked[step] = true
	case "answer-received":
		s.Answers[step] = str(d["value"])
	case "step-done":
		s.Pos++
	case "run-ended":
		s.Ended, s.EndState, s.Reason = true, str(d["state"]), str(d["reason"])
	}
}

// ChangeAllowed: a step with at least one line in the journal must be the same, at the same place.
func ChangeAllowed(s *State, nw Workflow) (bool, string) {
	for i, old := range s.WF.Steps {
		if s.Touched[old.ID] && (i >= len(nw.Steps) || !reflect.DeepEqual(old, nw.Steps[i])) {
			return false, old.ID
		}
	}
	return true, ""
}

type Action struct {
	Do   string // launch, append, result, wait, exit
	Key  Key
	Kind string
	Data map[string]any
	Code int
}

func add(kind string, kv ...any) Action {
	d := map[string]any{}
	for i := 0; i < len(kv); i += 2 {
		d[kv[i].(string)] = kv[i+1]
	}
	return Action{Do: "append", Kind: kind, Data: d}
}

func end(state string, reason any) []Action {
	return []Action{add("run-ended", "state", state, "reason", reason)}
}

func (s *State) isOpen(k Key) bool {
	for _, o := range s.Open {
		if o == k {
			return true
		}
	}
	return false
}

// one launch: its verdict if accepted, or the actions that lead to it.
func (s *State) one(k Key) (string, []Action) {
	if v, ok := s.Verdict[k]; ok {
		return v, nil
	}
	if s.isOpen(k) {
		return "", []Action{{Do: "wait"}}
	}
	if s.Fails[k] >= 3 {
		return "", end("blocked", "launch")
	}
	return "", []Action{{Do: "launch", Key: k}}
}

func Decide(s *State) []Action {
	if s.Ended {
		if s.EndState == "done" {
			return []Action{{Do: "exit", Code: 0}}
		}
		return []Action{{Do: "exit", Code: 20}}
	}
	if s.Pos >= len(s.WF.Steps) {
		return end("done", nil)
	}
	st := s.WF.Steps[s.Pos]
	done := []Action{add("step-done", "step", st.ID)}
	switch st.Kind {
	case "launch":
		if v, acts := s.one(Key{st.ID, st.Role, 0, 0}); v == "" {
			return acts
		}
		return done
	case "loop":
		for r := 1; r <= st.MaxRounds; r++ {
			if v, acts := s.one(Key{st.ID, st.Author, r, 0}); v == "" {
				return acts
			}
			v, acts := s.one(Key{st.ID, st.Checker, r, 0})
			if v == "" {
				return acts
			}
			if v == "pass" {
				return done
			}
		}
		return end("blocked", "rounds")
	case "question":
		if !s.Asked[st.ID] {
			return []Action{add("question-asked", "step", st.ID, "question", st.Question, "options", st.Options)}
		}
		switch v, ok := s.Answers[st.ID]; {
		case !ok:
			return []Action{{Do: "exit", Code: 10}}
		case v == "yes":
			return done
		}
		return end("given-up", "answer")
	case "parallel":
		var acts []Action
		open, ok, dead := 0, 0, false
		var todo []Key
		for k := 0; k < st.Count; k++ {
			key := Key{st.ID, st.Role, 0, k}
			if _, has := s.Verdict[key]; has {
				ok++
			} else if s.isOpen(key) {
				open++
			} else if s.Fails[key] >= 3 {
				dead = true
			} else {
				todo = append(todo, key)
			}
		}
		switch {
		case dead && open == 0:
			return end("blocked", "launch")
		case dead:
			return []Action{{Do: "wait"}}
		case ok == st.Count:
			return done
		}
		for _, key := range todo {
			if open >= st.Limit {
				break
			}
			acts = append(acts, Action{Do: "launch", Key: key})
			open++
		}
		if len(acts) == 0 {
			return []Action{{Do: "wait"}}
		}
		return acts
	case "script":
		return append([]Action{{Do: "result"}}, done...)
	case "noop":
		return done
	}
	return end("blocked", "kind")
}
