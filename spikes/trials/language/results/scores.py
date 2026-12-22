"""Scores of the language study: plan.md sections 1 and 6, weights and rules unchanged.
Scores 0, 1, 2; total = sum of weight x score / 2. Run: python3 scores.py"""
CRIT = ["C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9"]
WEIGHTS = {"own use": [25, 10, 10, 10, 15, 15, 5, 5, 5], "wide public": [20, 10, 25, 10, 10, 5, 10, 5, 5]}
# Each language with its best workflow option: its own engine. C6 and C7 are the blind scores.
SCORES = {  #                 C1 C2 C3 C4 C5 C6 C7 C8 C9
    "Python":              [2, 2, 1, 2, 2, 2, 2, 2, 2],
    "TypeScript, Node":    [2, 2, 1, 2, 2, 2, 2, 2, 2],
    "TypeScript, Bun":     [2, 2, 2, 2, 2, 1, 1, 2, 2],
    "Go":                  [1, 2, 2, 2, 2, 0, 2, 2, 2],
    "Rust (probe only)":   [1, 1, 2, 1, 2, 1, 2, 2, 2],  # C1, C5, C8, C9: those of Go, its stand-in; no engine written
}
WHY = {
    "C1": "lines 354 / 356 / 660, first full checker run passed for all three; Go is 1.86 times the best, under twice: 1",
    "C2": "standard library alone, a macOS route named (not run); Rust needs a crate and an unsafe block",
    "C3": "Go, Bun, Rust: copy one file; Python needs uv or Python, Node needs Node: one command, something needed before",
    "C4": "own engines: 0 package; Rust probe: 2 direct, 11 compiled",
    "C5": "decide tested alone in under 0.1 s, full checker in 89 to 106 s",
    "C6": "blind", "C7": "blind",
    "C8": "every measure of the own engines in the good band",
    "C9": "the journal replays under changed code; the rule of change is the same code in all",
}
VARIANTS = {
    "written rule (lines)": {},
    "size in bytes (Go C1 = 2)": {("Go", "C1"): 2},
    "TypeScript read less well (C6 = 1 on Node, 0 on Bun)": {("TypeScript, Node", "C6"): 1, ("TypeScript, Bun", "C6"): 0},
}


def totals(weights, change):
    out = {}
    for lang, s in SCORES.items():
        s = [change.get((lang, c), v) for c, v in zip(CRIT, s)]
        out[lang] = sum(w * v for w, v in zip(weights, s)) / 2
    return out


def first(t):
    best = max(t.values())
    return sorted(k for k, v in t.items() if abs(v - best) < 1e-9)


def moved(weights, change, scale):
    """Each weight moved by 5 up and down; with scale, the others are scaled so that the sum stays 100."""
    base, flips = first(totals(weights, change)), []
    for i, c in enumerate(CRIT):
        for delta in (5, -5):
            w = list(weights)
            w[i] += delta
            if w[i] < 0:
                continue
            if scale:
                rest = sum(weights) - weights[i]
                w = [x if j == i else x * (rest - delta) / rest for j, x in enumerate(w)]
            f = first(totals(w, change))
            if f != base:
                flips.append("%s %+d: %s" % (c, delta, " = ".join(f)))
    return flips


for name, change in VARIANTS.items():
    print("==", name)
    for aud, w in WEIGHTS.items():
        t = totals(w, change)
        print("  %-11s" % aud, "  ".join("%s %.1f" % (k, v) for k, v in sorted(t.items(), key=lambda x: -x[1])))
        print("              first:", " = ".join(first(t)))
        for scale in (False, True):
            f = moved(w, change, scale)
            print("              weights moved by 5%s: %s" % (" (sum kept at 100)" if scale else "", "first place unchanged" if not f else "; ".join(f)))
print("\nrules applied:")
for c in CRIT:
    print(" ", c, WHY[c])
