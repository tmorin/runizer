#!/usr/bin/env python3
"""Trial, thrown away later: can what an agent did to git itself (commit, add, branch) be undone (CG-86)? No token."""
import os, shutil, subprocess, tempfile


def git(d, *a): return subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@t", *a], cwd=d, capture_output=True, text=True, check=True).stdout.strip()
def seen(d): return git(d, "status", "--porcelain=v2", "--branch"), git(d, "diff", "--cached"), git(d, "for-each-ref"), git(d, "stash", "list")


with tempfile.TemporaryDirectory() as d, tempfile.TemporaryDirectory() as keep:
    git(d, "init", "-q", "-b", "main"); open(d + "/a", "w").write("1\n"); git(d, "add", "a"); git(d, "commit", "-qm", "one")
    open(d + "/b", "w").write("staged by the human\n"); git(d, "add", "b"); before = seen(d)
    branch, refs = git(d, "symbolic-ref", "HEAD"), dict(l.split()[::-1] for l in git(d, "for-each-ref", "--format=%(objectname) %(refname)").splitlines())
    shutil.copy2(d + "/.git/index", keep)
    git(d, "commit", "-qam", "by the agent"); git(d, "checkout", "-qb", "other"); open(d + "/c", "w").write("x"); git(d, "add", "c"); git(d, "stash")
    print("the agent moved git:", seen(d) != before)
    git(d, "symbolic-ref", "HEAD", branch)
    now = dict(l.split()[::-1] for l in git(d, "for-each-ref", "--format=%(objectname) %(refname)").splitlines())
    for r in now.keys() - refs.keys(): git(d, "update-ref", "-d", r)
    for r, h in refs.items(): git(d, "update-ref", r, h)
    shutil.copy2(keep + "/index", d + "/.git/index"); open(d + "/b", "w").write("staged by the human\n")
    if os.path.exists(d + "/c"): os.unlink(d + "/c")
    after = seen(d); print("put back:", after == before); print("lost from reach, still in the store:", len(git(d, "fsck", "--lost-found").splitlines()))
