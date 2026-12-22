//go:build !linux

package main

import (
	"os"
	"os/exec"
	"strconv"
	"strings"
)

// NOT RUN in the study (no macOS here): `ps -E` prints the environment after the command, for the user's own processes.
func marked(mark string) []int {
	var out []int
	b, _ := exec.Command("ps", "-axEww", "-o", "pid=,command=").Output()
	for _, line := range strings.Split(string(b), "\n") {
		f := strings.Fields(line)
		if len(f) < 2 {
			continue
		}
		pid, err := strconv.Atoi(f[0])
		if err != nil || pid == os.Getpid() {
			continue
		}
		for _, w := range f[1:] {
			if w == mark {
				out = append(out, pid)
				break
			}
		}
	}
	return out
}
