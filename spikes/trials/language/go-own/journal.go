package main

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"time"
)

// The journal: read by anyone, written by the one process that holds the lock.

func journalPath(dir string) string { return filepath.Join(dir, "journal.jsonl") }

// load folds the complete lines into a state; a cut last line is ignored. It returns the size of the complete part.
func load(dir string) (*State, int64, error) {
	s := NewState()
	raw, err := os.ReadFile(journalPath(dir))
	if err != nil && !os.IsNotExist(err) {
		return nil, 0, err
	}
	var good int64
	for len(raw) > 0 {
		i := bytes.IndexByte(raw, '\n')
		if i < 0 {
			break
		}
		var l Line
		if json.Unmarshal(raw[:i], &l) != nil {
			break
		}
		Apply(s, l)
		good += int64(i + 1)
		raw = raw[i+1:]
	}
	return s, good, nil
}

type Journal struct {
	f *os.File
	s *State
}

// openJournal is called with the lock held: it cuts the torn end, then appends.
func openJournal(dir string) (*Journal, error) {
	s, good, err := load(dir)
	if err != nil {
		return nil, err
	}
	_, statErr := os.Stat(journalPath(dir))
	f, err := os.OpenFile(journalPath(dir), os.O_WRONLY|os.O_APPEND|os.O_CREATE, 0o644)
	if err != nil {
		return nil, err
	}
	if st, _ := f.Stat(); st.Size() != good {
		f.Truncate(good)
		f.Sync()
	}
	if statErr != nil {
		syncDir(dir)
	}
	return &Journal{f, s}, nil
}

func syncDir(dir string) {
	if d, err := os.Open(dir); err == nil {
		d.Sync()
		d.Close()
	}
}

// Append writes one line, makes it safe on disk, then folds it into the state.
func (j *Journal) Append(kind string, launch string, data map[string]any) {
	l := Line{V: 1, N: j.s.N + 1, T: time.Now().UTC().Format("2006-01-02T15:04:05.000Z"), Kind: kind, Wave: "w1", Run: "r1", Repo: "main", Data: data}
	if launch != "" {
		l.Launch = &launch
	}
	b, err := json.Marshal(l)
	if err == nil {
		_, err = j.f.Write(append(b, '\n'))
	}
	if err == nil {
		err = j.f.Sync()
	}
	if err != nil {
		die(20, "journal: "+err.Error())
	}
	Apply(j.s, l)
}
