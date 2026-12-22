"""Finding and stopping the processes of a run by a mark in their environment (Linux: /proc)."""
import os, signal, time

VAR = "RZ_MARK"


def marked(mark):
    needle = (VAR + "=" + mark).encode()
    me, out = os.getpid(), []
    for name in os.listdir("/proc"):
        if name.isdigit() and int(name) != me:
            try:
                with open("/proc/%s/environ" % name, "rb") as f:
                    if needle not in f.read().split(b"\0"):
                        continue
                with open("/proc/%s/stat" % name) as f:
                    if f.read().rsplit(")", 1)[1].split()[0] != "Z":
                        out.append(int(name))
            except OSError:
                pass
    return out


def _signal(pids, sig):
    for pid in pids:
        try:
            os.kill(pid, sig)
        except OSError:
            pass


def kill_marked(mark, grace=0.2, limit=4.0):
    """TERM, a short grace, then KILL until nothing with the mark is alive."""
    pids = marked(mark)
    if not pids:
        return 0
    n = len(pids)
    _signal(pids, signal.SIGTERM)
    end = time.time() + grace
    while time.time() < end and marked(mark):
        time.sleep(0.01)
    end = time.time() + limit
    while time.time() < end:
        pids = marked(mark)
        if not pids:
            break
        _signal(pids, signal.SIGKILL)
        time.sleep(0.005)
    return n
