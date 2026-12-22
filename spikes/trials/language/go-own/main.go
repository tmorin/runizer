package main

import (
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"reflect"
	"sort"
	"strconv"
	"strings"
	"syscall"
	"time"
)

// The part that does: commands, lock, launches, signals.

func die(code int, msg string) {
	fmt.Fprintln(os.Stderr, "engine: "+msg)
	os.Exit(code)
}

func mark(dir string) string { return "RZ_RUN=" + dir }

// killMarked ends every process of the run, grandchildren that left the session included.
func killMarked(dir string) {
	for end := time.Now().Add(10 * time.Second); time.Now().Before(end); time.Sleep(3 * time.Millisecond) {
		pids := marked(mark(dir))
		if len(pids) == 0 {
			return
		}
		for _, p := range pids {
			syscall.Kill(p, syscall.SIGKILL)
		}
	}
}

// lock takes the lock of the folder; the kernel frees it when its holder dies, whatever the way.
func lock(dir string) (*os.File, bool) {
	f, err := os.OpenFile(filepath.Join(dir, "lock"), os.O_RDWR|os.O_CREATE, 0o644)
	if err != nil {
		die(30, err.Error())
	}
	// A launch being born (between fork and exec) still shares the lock of a killed engine for an instant:
	// while the process named in the lock is dead, try again; while it lives, refuse at once.
	for end := time.Now().Add(2 * time.Second); syscall.Flock(int(f.Fd()), syscall.LOCK_EX|syscall.LOCK_NB) != nil; time.Sleep(time.Millisecond) {
		if pid := holder(dir); (pid > 0 && syscall.Kill(pid, 0) == nil) || time.Now().After(end) {
			return f, false
		}
	}
	f.Truncate(0)
	f.WriteAt([]byte(strconv.Itoa(os.Getpid())+"\n"), 0)
	held = f // kept until the process ends: a file nobody holds is closed by the collector, and the lock is lost
	return f, true
}

var held *os.File

func holder(dir string) int {
	b, _ := os.ReadFile(filepath.Join(dir, "lock"))
	pid, _ := strconv.Atoi(strings.TrimSpace(string(b)))
	return pid
}

type event struct {
	id  string
	key Key
	ok  bool
	v   string
}

func launch(dir, id string, k Key, events chan<- event) {
	out := filepath.Join(dir, "out", id+".json")
	argv := append(strings.Fields(os.Getenv("RZ_HARNESS")), "--launch", id, "--step", k.Step, "--role", k.Role,
		"--round", strconv.Itoa(k.Round), "--slot", strconv.Itoa(k.Slot), "--out", out)
	cmd := exec.Command(argv[0], argv[1:]...)
	cmd.Env = append(os.Environ(), mark(dir), "RZ_LAUNCH="+id)
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
	err := cmd.Start()
	go func() {
		ev := event{id: id, key: k}
		if err == nil && cmd.Wait() == nil {
			var res struct{ Launch, Verdict string }
			b, _ := os.ReadFile(out)
			if json.Unmarshal(b, &res) == nil && res.Launch == id && (res.Verdict == "pass" || res.Verdict == "fail") {
				ev.ok, ev.v = true, res.Verdict
			}
		}
		events <- ev
	}()
}

func writeResult(dir string, s *State) {
	ids := []string{}
	for _, st := range s.WF.Steps[:s.Pos] {
		ids = append(ids, st.ID)
	}
	b, _ := json.Marshal(map[string]any{"steps": ids, "answers": s.Answers})
	tmp := filepath.Join(dir, "result.json.tmp")
	f, err := os.Create(tmp)
	if err != nil {
		die(20, err.Error())
	}
	f.Write(b)
	f.Sync()
	f.Close()
	os.Rename(tmp, filepath.Join(dir, "result.json"))
}

func start(dir, wfPath string) {
	var nw *Workflow
	if wfPath != "" {
		b, err := os.ReadFile(wfPath)
		nw = &Workflow{}
		if err != nil || json.Unmarshal(b, nw) != nil {
			die(30, "cannot read the workflow "+wfPath)
		}
		os.MkdirAll(dir, 0o755)
	} else if _, err := os.Stat(journalPath(dir)); err != nil {
		die(30, "no run in "+dir)
	}
	sigs := make(chan os.Signal, 4)
	signal.Notify(sigs, syscall.SIGTERM, syscall.SIGINT)
	if _, ok := lock(dir); !ok {
		die(30, fmt.Sprintf("process %d works on this run", holder(dir)))
	}
	if s, _, _ := load(dir); !s.Started && nw == nil {
		die(30, "no run in "+dir)
	} else if s.Started && nw != nil && !s.Ended && !reflect.DeepEqual(s.WF, *nw) {
		if ok, step := ChangeAllowed(s, *nw); !ok {
			die(30, "the workflow changes step "+step+", already started")
		}
	}
	j, err := openJournal(dir)
	if err != nil {
		die(30, err.Error())
	}
	s := j.s
	if !s.Started {
		j.Append("run-started", "", map[string]any{"workflow": *nw})
	} else if nw != nil && !s.Ended && !reflect.DeepEqual(s.WF, *nw) {
		j.Append("workflow-changed", "", map[string]any{"workflow": *nw})
	}
	if len(s.Open) > 0 { // launches of a dead engine: stop them, then say they are lost
		killMarked(dir)
		ids := []string{}
		for id := range s.Open {
			ids = append(ids, id)
		}
		sort.Strings(ids)
		for _, id := range ids {
			j.Append("launch-lost", id, keyData(s.Open[id]))
		}
	}
	os.MkdirAll(filepath.Join(dir, "out"), 0o755)
	events := make(chan event, 64)
	stop := func() {
		killMarked(dir)
		os.Exit(40)
	}
	for {
		select {
		case <-sigs:
			stop()
		default:
		}
		wait := false
		for _, a := range Decide(s) {
			switch a.Do {
			case "launch":
				id := fmt.Sprintf("L%d", s.N+1)
				j.Append("launch-started", id, keyData(a.Key))
				launch(dir, id, a.Key, events)
			case "append":
				j.Append(a.Kind, "", a.Data)
			case "result":
				writeResult(dir, s)
			case "exit":
				os.Exit(a.Code)
			case "wait":
				wait = true
			}
		}
		if wait {
			select {
			case <-sigs:
				stop()
			case ev := <-events:
				d := keyData(ev.key)
				if ev.ok {
					d["verdict"] = ev.v
					j.Append("launch-done", ev.id, d)
				} else {
					j.Append("launch-failed", ev.id, d)
				}
			}
		}
	}
}

func answer(dir, value string) {
	if _, err := os.Stat(journalPath(dir)); err != nil {
		die(30, "no run in "+dir)
	}
	if _, ok := lock(dir); !ok {
		die(30, "the engine works: no question waits")
	}
	s, _, _ := load(dir)
	if a := Decide(s); !s.Started || len(a) != 1 || a[0].Code != 10 {
		die(30, "no question waits")
	}
	st := s.WF.Steps[s.Pos]
	for _, o := range st.Options {
		if o == value {
			j, err := openJournal(dir)
			if err != nil {
				die(30, err.Error())
			}
			j.Append("answer-received", "", map[string]any{"step": st.ID, "value": value})
			os.Exit(0)
		}
	}
	die(30, "the answer must be one of "+strings.Join(st.Options, ", "))
}

func status(dir string) {
	s, _, err := load(dir)
	if err != nil || !s.Started {
		die(30, "no run in "+dir)
	}
	out := map[string]any{"state": "active", "step": nil, "reason": nil, "lines": s.N}
	if s.Pos < len(s.WF.Steps) {
		out["step"] = s.WF.Steps[s.Pos].ID
	}
	if s.Ended {
		out["state"] = s.EndState
		if s.Reason != "" {
			out["reason"] = s.Reason
		}
	} else if a := Decide(s); len(a) == 1 && a[0].Code == 10 {
		out["state"] = "waiting"
	}
	b, _ := json.Marshal(out)
	fmt.Println(string(b))
}

func stopCmd(dir string) {
	if _, err := os.Stat(filepath.Join(dir, "lock")); err != nil {
		die(30, "no run in "+dir)
	}
	asked := time.Time{}
	for {
		f, ok := lock(dir)
		if ok {
			break
		}
		f.Close()
		pid := holder(dir)
		if asked.IsZero() && pid > 0 {
			syscall.Kill(pid, syscall.SIGTERM)
			asked = time.Now()
		} else if pid > 0 && time.Since(asked) > 4*time.Second {
			syscall.Kill(pid, syscall.SIGKILL)
		}
		time.Sleep(5 * time.Millisecond)
	}
	killMarked(dir)
}

func main() {
	args := os.Args[1:]
	if len(args) == 0 {
		die(30, "usage: engine start|answer|status|stop --dir D [--workflow W.json] [VALUE]")
	}
	var dir, wf string
	var rest []string
	for i := 1; i < len(args); i++ {
		switch {
		case args[i] == "--dir" && i+1 < len(args):
			i++
			dir = args[i]
		case args[i] == "--workflow" && i+1 < len(args):
			i++
			wf = args[i]
		default:
			rest = append(rest, args[i])
		}
	}
	if dir == "" {
		die(30, "--dir is needed")
	}
	dir, _ = filepath.Abs(dir)
	switch {
	case args[0] == "start":
		start(dir, wf)
	case args[0] == "answer" && len(rest) == 1:
		answer(dir, rest[0])
	case args[0] == "status":
		status(dir)
	case args[0] == "stop":
		stopCmd(dir)
	default:
		die(30, "unknown command")
	}
}
