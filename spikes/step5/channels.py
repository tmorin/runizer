"""W0 probe: the two channels the core serves OUTSIDE the sandbox, each on a Unix socket. Standard library only.

- ``Egress``: an HTTPS ``CONNECT`` proxy that opens tunnels only to the allowed hosts, port 443. TLS stays end to end
  between the harness and the provider, so the proxy never sees the credential. It keeps verdicts, not counts. A refused host is named
  only when it is on a fixed list: any other name is text the agent chose, which could carry the credential to the report.
- ``ReportEndpoint``: one report-only MCP server per connection.
"""
import collections
import os
import re
import socket
import socketserver
import subprocess
import sys
import threading

HERE = os.path.dirname(os.path.abspath(__file__))
MCP_SERVER = os.path.join(HERE, "..", "core", "mcp_server.py")


KNOWN_HOSTS = {"statsig.anthropic.com", "console.anthropic.com", "platform.claude.com", "claude.ai", "claude.com",
               "code.claude.com", "downloads.claude.ai", "mcp-proxy.anthropic.com", "raw.githubusercontent.com",
               "registry.npmjs.org", "storage.googleapis.com", "sentry.io"}


class _Server(socketserver.ThreadingMixIn, socketserver.UnixStreamServer):
    daemon_threads = True

    def __init__(self, path, handler):
        super().__init__(path, handler)
        os.chmod(path, 0o600)
        threading.Thread(target=self.serve_forever, daemon=True).start()

    def handle_error(self, request, client_address):  # a peer that vanishes is not an event
        pass


def _pump(src, dst):
    try:
        while True:
            data = src.recv(65536)
            if not data:
                break
            dst.sendall(data)
    except OSError:
        pass
    try:
        dst.shutdown(socket.SHUT_WR)
    except OSError:
        pass


class _EgressHandler(socketserver.BaseRequestHandler):
    def _answer(self, line):
        self.request.sendall(("HTTP/1.1 %s\r\ncontent-length: 0\r\nconnection: close\r\n\r\n" % line).encode())

    def handle(self):
        self.request.settimeout(30)
        head = b""
        while b"\r\n\r\n" not in head:
            data = self.request.recv(4096)
            if not data or len(head) > 16384:
                return
            head += data
        head, rest = head.split(b"\r\n\r\n", 1)
        match = re.fullmatch(r"CONNECT ([A-Za-z0-9.-]+):(\d{1,5}) HTTP/1\.[01]", head.decode("latin-1").split("\r\n")[0])
        if not match:
            self.server.seen["refused", "(not CONNECT)"] += 1
            return self._answer("405 Method Not Allowed")
        host, port = match.group(1).lower(), int(match.group(2))
        if host not in self.server.allowed or port != 443:
            known = host in self.server.allowed or host in KNOWN_HOSTS
            self.server.seen["refused", host if known else "(other)"] += 1
            return self._answer("403 Forbidden")
        try:
            up = socket.create_connection(self.server.upstream.get(host, (host, port)), timeout=20)
        except OSError:
            self.server.seen["unreachable", "%s:%d" % (host, port)] += 1
            return self._answer("502 Bad Gateway")
        self.server.seen["opened", "%s:%d" % (host, port)] += 1
        with up:
            up.settimeout(None)
            self.request.settimeout(None)
            self.request.sendall(b"HTTP/1.1 200 Connection Established\r\n\r\n")
            if rest:
                up.sendall(rest)
            back = threading.Thread(target=_pump, args=(up, self.request), daemon=True)
            back.start()
            _pump(self.request, up)
            back.join()


class Egress(_Server):
    def __init__(self, path, allowed, upstream=None):
        self.allowed = {h.lower() for h in allowed}
        self.upstream = upstream or {}  # simulation only: where an allowed host really leads
        self.seen = collections.Counter()
        super().__init__(path, _EgressHandler)

    def summary(self):
        return ["%s %s" % k for k in sorted(self.seen)]  # no counts: the agent could encode data in them


class _ReportHandler(socketserver.BaseRequestHandler):
    def handle(self):
        proc = subprocess.Popen([sys.executable, MCP_SERVER, "--report-only", self.server.run_dir, self.server.workdir],
                                stdin=self.request.fileno(), stdout=self.request.fileno(), stderr=subprocess.DEVNULL)
        proc.wait()


class ReportEndpoint(_Server):
    def __init__(self, path, run_dir, workdir):
        self.run_dir, self.workdir = run_dir, workdir
        super().__init__(path, _ReportHandler)
