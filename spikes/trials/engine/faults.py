"""Trial, thrown away later: does play.mjs see a fault? Each one is put in a copy of the model or of the engine, then 600 waves (100 for the slowest) are played."""
import os, shutil, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
S=tempfile.mkdtemp(); os.chdir(os.path.dirname(os.path.abspath(__file__)))
M={ # name: (file, old, new)
"none":("model.mjs","",""),
"a decision in several lines":("play.mjs","if (acts[0].do === \"record\") {","if (false) {"),
"cause answered without end":("model.mjs","if (r.used.includes(c)) return block(s, r, \"same-cause-twice\");",""),
"same block unblocked without end + cause":("model.mjs","again || cause === \"wrong-objective\"","cause === \"wrong-objective\""),
"interrupted action done again":("play.mjs","if (a === \"started\") add({ kind: \"action-ended\", run: r, ok: false });","if (a === \"started\") { s.acts[r] = null; }"),
"commit not looked for on disk":("play.mjs","if (what === \"run\" && !run(s, r).committed)","if (false)"),
"launch during a pause":("model.mjs","return all.filter((a) => a.do === \"record\");","return all;"),
"lane in one folder":("model.mjs","set: { copy: lane.length > 1 }","set: { copy: false }"),
"fix run without end":("model.mjs","if (l.fix) s.fixUsed = true;",""),
"folder given back too early":("model.mjs","s.joining || s.runs.some((x) => x.id !== r.id && moves(x) && !x.copy)","s.joining"),
"join not put back":("play.mjs","if (s.joining) { const at","if (false) { const at"),
"runs waiting for the fix forgotten":("play.mjs","for (const r of afterFix(s))","for (const r of [])"),
"result kept after use":("model.mjs","case \"count\": delete s.last[key];","case \"count\":"),
"old launches left alive":("play.mjs","disk.procs = {};\n\t\tfor","for"),
}
def go(k):
    f,a,b=M[k]; d=f"{S}/mut_{abs(hash(k))}"; os.makedirs(d,exist_ok=True)
    for x in("model.mjs","play.mjs"):
        t=open(x).read()
        if x==f and a: assert a in t,k; t=t.replace(a,b,1)
        open(f"{d}/{x}","w").write(t)
    try: o=subprocess.run(["timeout","25","node","play.mjs","100" if k.startswith("a decision") else "600","1"],cwd=d,capture_output=True,text=True); r=[l for l in o.stdout.split('\n') if 'rong' in l.lower()] or [(o.stderr.strip().split('\n') or [''])[4:6] or f'exit {o.returncode}']
    finally: shutil.rmtree(d)
    return k,r[:2]
with ThreadPoolExecutor(4) as ex:
    for k,r in ex.map(go,[k for k in M]): print(f"{k:42} {str(r)[:210]}")
