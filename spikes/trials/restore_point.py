#!/usr/bin/env python3
"""Trial, thrown away later: can a restore point (CG-85, CG-86) be kept with git, invisible and exact? No token.

Three ways are compared: under a ref, with a private store of objects, and the same without the filters of git.
"""
import os, subprocess, sys, tempfile


def git(*a, cwd, env=None, data=None):
    r = subprocess.run(["git", *a], cwd=cwd, env={**os.environ, **(env or {})}, input=data, capture_output=True)
    if r.returncode: raise SystemExit(f"git {a}: {r.stderr.decode()}")
    return r.stdout


def state(d):
    s = {}
    for root, dirs, files in os.walk(d):
        dirs[:] = [x for x in dirs if x not in (".git", ".runizer")]
        for f in files:
            p = os.path.join(root, f)
            s[os.path.relpath(p, d)] = (os.readlink(p) if os.path.islink(p) else open(p, "rb").read(), os.lstat(p).st_mode & 0o111)
    return s


def project(d):
    w = lambda n, b: (os.makedirs(os.path.dirname(f"{d}/{n}") or d, exist_ok=True), open(f"{d}/{n}", "wb").write(b))
    git("init", "-q", cwd=d); w(".gitattributes", b"* text=auto\n"); w(".gitignore", b"ignored/\n")
    w("a.txt", b"one\n"); w("gone.txt", b"x\n"); w("sub/run.sh", b"#!/bin/sh\n"); os.chmod(f"{d}/sub/run.sh", 0o755)
    git("add", "-A", cwd=d); git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "start", cwd=d)
    open(f"{d}/.git/info/exclude", "a").write(".runizer/local/\n")
    w("a.txt", b"two, not committed\n"); w("new name \xc3\xa9.txt".encode("latin1").decode(), b"new\n"); w("crlf.txt", b"l1\r\nl2\r\n")
    os.symlink("a.txt", f"{d}/link"); w("ignored/x", b"i\n"); w("staged.txt", b"s\n"); git("add", "staged.txt", cwd=d)


def environment(d, private):
    e = {"GIT_INDEX_FILE": f"{d}/.runizer/local/index"}
    os.makedirs(f"{d}/.runizer/local/objects", exist_ok=True)
    if private:
        e.update(GIT_OBJECT_DIRECTORY=f"{d}/.runizer/local/objects", GIT_ALTERNATE_OBJECT_DIRECTORIES=f"{d}/.git/objects")
    return e


def take(d, way):
    e = environment(d, way != "ref")
    if way != "raw":
        git("add", "-A", cwd=d, env=e); tree = git("write-tree", cwd=d, env=e).decode().strip()
        if way == "ref":
            c = git("-c", "user.name=t", "-c", "user.email=t@t", "commit-tree", tree, "-m", "restore point", cwd=d, env=e).decode().strip()
            git("update-ref", "refs/runizer/r1", c, cwd=d)
        return tree
    lines = b""
    for n in filter(None, git("ls-files", "-z", "--cached", "--others", "--exclude-standard", cwd=d).split(b"\0")):
        p = os.path.join(d.encode(), n)
        if not os.path.lexists(p): continue
        link = os.path.islink(p); data = os.readlink(p) if link else open(p, "rb").read()
        mode = b"120000" if link else b"100755" if os.lstat(p).st_mode & 0o111 else b"100644"
        lines += mode + b" " + git("hash-object", "-w", "--no-filters", "--stdin", cwd=d, env=e, data=data).strip() + b"\t" + n + b"\0"
    git("update-index", "-z", "--index-info", cwd=d, env=e, data=lines)
    return git("write-tree", cwd=d, env=e).decode().strip()


def back(d, tree, way):
    e = environment(d, way != "ref")
    old = {}
    for line in filter(None, git("ls-tree", "-rz", tree, cwd=d, env=e).split(b"\0")):
        meta, n = line.split(b"\t", 1); old[n] = meta.split()
    now = set(filter(None, git("ls-files", "-z", "--cached", "--others", "--exclude-standard", cwd=d).split(b"\0")))
    for n in now - set(old):
        if os.path.lexists(os.path.join(d.encode(), n)): os.unlink(os.path.join(d.encode(), n))
    if way != "raw":
        git("read-tree", tree, cwd=d, env=e); git("checkout-index", "-af", cwd=d, env=e); return
    for n, (mode, _, h) in old.items():
        p = os.path.join(d.encode(), n); data = git("cat-file", "blob", h.decode(), cwd=d, env=e)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        if os.path.lexists(p): os.unlink(p)
        if mode == b"120000": os.symlink(data, p); continue
        tmp = p + b".runizer-tmp"; open(tmp, "wb").write(data); os.chmod(tmp, 0o755 if mode == b"100755" else 0o644); os.replace(tmp, p)


for way in ("ref", "private", "raw"):
    with tempfile.TemporaryDirectory() as d:
        project(d); before, index, count = state(d), git("diff", "--cached", "--name-only", cwd=d), git("count-objects", cwd=d)
        tree = take(d, way)
        seen = bool(git("for-each-ref", "refs/runizer", cwd=d)) or git("count-objects", cwd=d) != count
        os.unlink(d + "/a.txt"); open(d + "/sub/run.sh", "w").write("broken"); os.chmod(d + "/sub/run.sh", 0o644)
        open(d + "/by-agent.txt", "w").write("x"); os.unlink(d + "/link"); open(d + "/crlf.txt", "wb").write(b"no\n")
        back(d, tree, way)
        after = state(d); wrong = sorted(k for k in before.keys() | after.keys() if before.get(k) != after.get(k))
        print(f"{way:8} visible in the project's git: {seen!s:5}  not put back exactly: {wrong or 'none'}  staged kept: {index == git('diff', '--cached', '--name-only', cwd=d)}")
