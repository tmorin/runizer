package main

import (
	"bytes"
	"os"
	"strconv"
)

// marked lists the living processes whose environment holds the mark (NAME=value).
func marked(mark string) []int {
	var out []int
	needle := []byte("\x00" + mark + "\x00")
	ents, _ := os.ReadDir("/proc")
	for _, e := range ents {
		pid, err := strconv.Atoi(e.Name())
		if err != nil || pid == os.Getpid() {
			continue
		}
		env, err := os.ReadFile("/proc/" + e.Name() + "/environ")
		if err == nil && bytes.Contains(append([]byte{0}, append(env, 0)...), needle) {
			out = append(out, pid)
		}
	}
	return out
}
