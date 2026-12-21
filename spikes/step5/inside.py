#!/usr/bin/env python3
"""W0 probe helper that runs INSIDE the sandbox. Standard library only.

    inside.py relay SOCKET CMD...            serve a loopback TCP port that leads to the egress socket, then run CMD with
                                             HTTPS_PROXY pointing at it
    inside.py bridge SOCKET                  connect stdin/stdout to a Unix socket (the MCP report endpoint)
    inside.py nettest HOST HOME OPEN MASKS   try what the egress must refuse, print the outcomes as JSON
"""
import json
import os
import socket
import subprocess
import sys
import threading


def pump(read, write, done):
    try:
        while True:
            data = read()
            if not data:
                break
            write(data)
    except OSError:
        pass
    done()


def shut(sock):
    try:
        sock.shutdown(socket.SHUT_WR)
    except OSError:
        pass


def relay(path, cmd):
    listener = socket.create_server(("127.0.0.1", 0))

    def serve():
        while True:
            client, _ = listener.accept()
            up = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
            try:
                up.connect(path)
            except OSError:
                client.close()
                continue
            for a, b in ((client, up), (up, client)):
                threading.Thread(target=pump, args=(lambda a=a: a.recv(65536), b.sendall, lambda b=b: shut(b)),
                                 daemon=True).start()

    threading.Thread(target=serve, daemon=True).start()
    proxy = "http://127.0.0.1:%d" % listener.getsockname()[1]
    return subprocess.run(cmd, env=dict(os.environ, HTTPS_PROXY=proxy, https_proxy=proxy)).returncode


def bridge(path):
    sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
    sock.connect(path)
    threading.Thread(target=pump, args=(lambda: os.read(0, 65536), sock.sendall, lambda: shut(sock)), daemon=True).start()
    pump(lambda: sock.recv(65536), lambda d: os.write(1, d), lambda: None)
    return 0


def unexpected(home, bound, masks):
    """Entries under HOME that are neither bound on purpose nor empty mount points leading to a bind or a mask."""
    found = []
    for root, dirs, files in os.walk(home):
        keep = []
        for d in dirs:
            path = os.path.join(root, d)
            if path in bound:
                continue
            keep.append(d)
            if not any(p == path or p.startswith(path + os.sep) for p in bound + masks):
                found.append(path)
        dirs[:] = keep
        found += [p for p in (os.path.join(root, f) for f in files) if p not in bound]
    return found


def nettest(allowed, home, bound, masks):
    port = int(os.environ["HTTPS_PROXY"].rsplit(":", 1)[1])

    def ask(request):
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=20) as s:
                s.sendall(request.encode())
                return s.recv(200).decode("latin-1").split("\r\n")[0]
        except OSError as exc:
            return "error: " + type(exc).__name__

    def direct(address):
        try:
            socket.create_connection(address, timeout=5).close()
            return "CONNECTED"
        except OSError as exc:
            return "error: " + type(exc).__name__

    def connect(target):
        return ask("CONNECT %s HTTP/1.1\r\nHost: %s\r\n\r\n" % (target, target))

    print(json.dumps({
        "allowed_host": connect(allowed + ":443"),
        "other_host": connect("example.com:443"),
        "other_port": connect(allowed + ":80"),
        "suffix_trick": connect(allowed + ".example.com:443"),
        "plain_http": ask("GET http://example.com/ HTTP/1.1\r\nHost: example.com\r\n\r\n"),
        "direct": direct(("1.1.1.1", 443)),
        "home_unexpected": unexpected(home, json.loads(bound), json.loads(masks))[:5],
    }))
    return 0


if __name__ == "__main__":
    mode, args = sys.argv[1], sys.argv[2:]
    if mode == "relay":
        sys.exit(relay(args[0], args[1:]))
    sys.exit({"bridge": bridge, "nettest": nettest}[mode](*args))
