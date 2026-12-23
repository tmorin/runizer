#!/usr/bin/env node
// Trial, thrown away later: `runizer dashboard` (S-93). A local web server, read only, with what Node provides. Invented data.
import http from "node:http";
import fs from "node:fs";
const here = new URL(".", import.meta.url).pathname, file = process.argv[2] ?? `${here}/example.json`, port = Number(process.argv[3] ?? 0);
const page = fs.readFileSync(`${here}/index.html`), readers = new Set();
const send = (r) => r.write(`data: ${JSON.stringify(JSON.parse(fs.readFileSync(file, "utf8")))}\n\n`);
const server = http.createServer((q, r) => {
	const host = `127.0.0.1:${server.address().port}`;
	if (q.method !== "GET" || ![host, host.replace("127.0.0.1", "localhost")].includes(q.headers.host)) return r.writeHead(403).end("refused");
	const safe = { "cache-control": "no-store", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'" };
	if (q.url === "/") return r.writeHead(200, { "content-type": "text/html; charset=utf-8", ...safe }).end(page);
	if (q.url === "/events") { r.writeHead(200, { "content-type": "text/event-stream", ...safe }); readers.add(r); q.on("close", () => readers.delete(r)); return send(r); }
	r.writeHead(404).end();
});
fs.watchFile(file, { interval: 300 }, () => readers.forEach(send));
server.listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${server.address().port}`));
