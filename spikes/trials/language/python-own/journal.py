"""The journal: one JSON object per line, append only, one writer (lock held with flock, it names the process)."""
import fcntl, json, os, time

NAME, LOCK = "journal.jsonl", "lock"


def read(d):
    """The complete lines and their size in bytes; a last line cut by a crash is ignored."""
    try:
        with open(os.path.join(d, NAME), "rb") as f:
            raw = f.read()
    except OSError:
        return [], 0
    good = raw.rfind(b"\n") + 1
    return [json.loads(x) for x in raw[:good].splitlines()], good


def take_lock(d):
    """The lock, or None when a living process holds it. The kernel frees it when its holder dies."""
    fd = os.open(os.path.join(d, LOCK), os.O_RDWR | os.O_CREAT, 0o644)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        os.close(fd)
        return None
    os.ftruncate(fd, 0)
    os.write(fd, b"%d\n" % os.getpid())
    return fd


def holder(d):
    try:
        with open(os.path.join(d, LOCK)) as f:
            return int(f.read().strip() or 0)
    except (OSError, ValueError):
        return 0


class Writer:
    def __init__(self, d, n, good):
        self.n = n
        self.fd = os.open(os.path.join(d, NAME), os.O_WRONLY | os.O_APPEND | os.O_CREAT, 0o644)
        if os.fstat(self.fd).st_size != good:  # a cut line: removed before the next line is written
            os.ftruncate(self.fd, good)
        if n == 0:
            dfd = os.open(d, os.O_RDONLY)
            os.fsync(dfd)
            os.close(dfd)

    def append(self, kind, data, launch=None):
        self.n += 1
        now = time.time()
        t = time.strftime("%Y-%m-%dT%H:%M:%S", time.gmtime(now)) + ".%03dZ" % (now % 1 * 1000)
        line = {"v": 1, "n": self.n, "t": t, "kind": kind, "wave": "w1", "run": "r1", "task": None, "launch": launch, "repo": "main", "data": data}
        os.write(self.fd, (json.dumps(line, separators=(",", ":")) + "\n").encode())
        os.fsync(self.fd)
        return line
