"""Does the lock of python-own survive its holder for the time a child sits between fork and exec?
A holder takes the lock with the engine's own take_lock, forks a child that waits 0.5 s before exec
(the window, made wide), and is killed. Another process then calls take_lock, as `start` would."""
import os, signal, sys, tempfile, time
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "wp-a-python", "own"))
import journal
d = tempfile.mkdtemp()
holder = os.fork()
if holder == 0:
    journal.take_lock(d)
    if os.fork() == 0:
        time.sleep(0.5)                      # between fork and exec: the lock file is still open here
        os.execv("/bin/sleep", ["sleep", "1"])   # close-on-exec acts only now
    time.sleep(60)
time.sleep(0.2)
os.kill(holder, signal.SIGKILL); os.waitpid(holder, 0)
print("holder killed; take_lock at once:", "REFUSED (lock still held by the child)" if journal.take_lock(d) is None else "taken")
time.sleep(0.6)
print("after the exec of the child:", "refused" if journal.take_lock(d) is None else "taken")
