#!/usr/bin/env node
// Trial, thrown away later: when an assistant starts Runizer from its harness, does the work go on after the command ends or is cut? No token.
//   detached.mjs plain DIR | detached.mjs apart DIR | detached.mjs request DIR TEXT
import { spawn } from "node:child_process";
import fs from "node:fs";
const [mode, dir, text] = process.argv.slice(2);
const log = `${dir}/journal.txt`, box = `${dir}/requests`;
fs.mkdirSync(box, { recursive: true });
if (mode === "work" || mode === "plain") {
	fs.appendFileSync(log, `started pid ${process.pid}\n`);
	let n = 0;
	setInterval(() => {
		for (const f of fs.readdirSync(box).filter((f) => !f.endsWith(".tmp")).sort()) {
			const line = fs.readFileSync(`${box}/${f}`, "utf8");
			fs.appendFileSync(log, `request ${f} ${line}\n`);
			fs.unlinkSync(`${box}/${f}`);
			if (line === "stop") process.exit(0);
		}
		if (++n % 10 === 0) fs.appendFileSync(log, `alive ${n / 10}\n`);
		if (n > 1500) process.exit(0);
	}, 100);
} else if (mode === "apart") {
	const p = spawn(process.execPath, [process.argv[1], "work", dir], { detached: true, stdio: "ignore" });
	p.unref();
	console.log(`working in the background, pid ${p.pid}`);
} else {
	const f = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
	fs.writeFileSync(`${box}/${f}.tmp`, text);
	fs.renameSync(`${box}/${f}.tmp`, `${box}/${f}`);
	const t = Date.now();
	while (!fs.readFileSync(log, "utf8").includes(f)) if (Date.now() - t > 3000) { console.log("not read"); process.exit(1); }
	console.log(`read after ${Date.now() - t} ms`);
}
